package handlers

import (
	"bytes"
	"encoding/json"
	"net/url"
	"strings"

	"github.com/gofiber/fiber/v2"

	"backend/internal/models"
	"backend/internal/repository"
)

// SiteHandler serves the public website bundle: every piece of landing-page
// content (site copy, nav, section intros, footer structure) from the
// settings store plus the content catalog (topics, projects, resources,
// regions) from their tables. Unauthenticated by design — the public
// landing page calls it.
type SiteHandler struct {
	settingRepo *repository.SettingRepository
	contentRepo *repository.ContentRepository
}

// NewSiteHandler wires the dependencies.
func NewSiteHandler(settingRepo *repository.SettingRepository, contentRepo *repository.ContentRepository) *SiteHandler {
	return &SiteHandler{settingRepo: settingRepo, contentRepo: contentRepo}
}

// SiteBundle is the GET /api/site response.
type SiteBundle struct {
	Settings    map[string]json.RawMessage `json:"settings"`
	Topics      []models.Topic             `json:"topics"`
	Initiatives []models.Initiative        `json:"initiatives"`
	Resources   []models.Resource          `json:"resources"`
	Regions     []models.Region            `json:"regions"`
}

// Site handles GET /api/site[?lang=id]. Base content is English; for a
// supported language the translated settings documents and content fields
// replace the base values (missing translations fall back to English).
func (h *SiteHandler) Site(c *fiber.Ctx) error {
	lang := requestLang(c.Query("lang"))
	settings, err := h.settingRepo.ListAll()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	settingsMap := localizeSettings(settings, lang)

	topics, err := h.contentRepo.ListTopics()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	initiatives, err := h.contentRepo.ListInitiatives()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	resources, err := h.contentRepo.ListResources()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	regions, err := h.contentRepo.ListRegions()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	bundle := SiteBundle{
		Settings:    settingsMap,
		Topics:      topics,
		Initiatives: initiatives,
		Resources:   resources,
		Regions:     regions,
	}
	localizeBundle(&bundle, lang)
	return c.JSON(bundle)
}

// maxSettingBytes caps one settings document; the largest seeded value
// (footer) is a few KB, so 64 KB leaves ample room without allowing abuse.
const maxSettingBytes = 64 * 1024

// ListSettings handles GET /api/settings — every settings document keyed
// by name (base keys plus "<key>@<lang>" translations), for the admin editor.
func (h *SiteHandler) ListSettings(c *fiber.Ctx) error {
	settings, err := h.settingRepo.ListAll()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	settingsMap := make(map[string]json.RawMessage, len(settings))
	for _, s := range settings {
		if !isInternalSettingKey(s.Key) {
			settingsMap[s.Key] = json.RawMessage(s.Value)
		}
	}
	return c.JSON(fiber.Map{"settings": settingsMap})
}

// UpdateSetting handles PUT /api/settings/:key. The request body IS the new
// JSON document. Only base keys that already exist (seeded by
// bootstrapSettings) can be updated; "<key>@<lang>" translations of an
// existing base key are created on first save. The editor therefore cannot
// invent arbitrary keys.
func (h *SiteHandler) UpdateSetting(c *fiber.Ctx) error {
	// Fiber does not unescape path params; "site%40id" must become "site@id".
	key, err := url.PathUnescape(c.Params("key"))
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid setting key"})
	}
	body := bytes.TrimSpace(c.Body())
	if len(body) == 0 || len(body) > maxSettingBytes || !json.Valid(body) {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "body must be a valid JSON document (max 64 KB)"})
	}
	if isInternalSettingKey(key) {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "setting not found"})
	}
	baseKey, lang, translated := strings.Cut(key, settingLangSeparator)
	if translated && !models.SupportedLanguages[lang] {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "unsupported language " + lang})
	}
	base, err := h.settingRepo.FindByKey(baseKey)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	if base == nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": "setting not found"})
	}
	setting := base
	if translated {
		if setting, err = h.settingRepo.FindByKey(key); err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
		}
		if setting == nil {
			setting = &models.SiteSetting{Key: key}
		}
	}
	var compact bytes.Buffer
	if err := json.Compact(&compact, body); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid JSON"})
	}
	if err := h.settingRepo.UpdateValue(setting, compact.String()); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"key": key, "value": json.RawMessage(compact.Bytes())})
}
