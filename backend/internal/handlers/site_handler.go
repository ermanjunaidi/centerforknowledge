package handlers

import (
	"encoding/json"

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

// Site handles GET /api/site.
func (h *SiteHandler) Site(c *fiber.Ctx) error {
	settings, err := h.settingRepo.ListAll()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	settingsMap := make(map[string]json.RawMessage, len(settings))
	for _, s := range settings {
		settingsMap[s.Key] = json.RawMessage(s.Value)
	}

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

	return c.JSON(SiteBundle{
		Settings:    settingsMap,
		Topics:      topics,
		Initiatives: initiatives,
		Resources:   resources,
		Regions:     regions,
	})
}