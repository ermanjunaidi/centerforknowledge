package handlers

import (
	"errors"
	"strconv"

	"github.com/gofiber/fiber/v2"

	"backend/internal/service"
)

// ContentHandler exposes admin-side CRUD over the website content catalog
// (topics, initiatives, resources, regions). Every endpoint is gated by the
// content:* permission keys defined in the RBAC catalog.
type ContentHandler struct {
	contentService *service.ContentService
}

// NewContentHandler wires the dependency.
func NewContentHandler(contentService *service.ContentService) *ContentHandler {
	return &ContentHandler{contentService: contentService}
}

// parseID parses a uint path param; returns 0 + writes a 400 on failure.
func parseID(c *fiber.Ctx, name string) (uint, bool) {
	id, err := strconv.ParseUint(c.Params(name), 10, 64)
	if err != nil {
		_ = c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid " + name})
		return 0, false
	}
	return uint(id), true
}

// mapContentErr converts service content errors into status codes.
func mapContentErr(c *fiber.Ctx, err error) error {
	switch {
	case errors.Is(err, service.ErrContentNotFound):
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"error": err.Error()})
	case errors.Is(err, service.ErrSlugTaken):
		return c.Status(fiber.StatusConflict).JSON(fiber.Map{"error": err.Error()})
	case errors.Is(err, service.ErrTopicNotFound):
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	default:
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": err.Error()})
	}
}

// ─── Topics ──────────────────────────────────────────────────────────────

// ListTopics handles GET /api/content/topics.
func (h *ContentHandler) ListTopics(c *fiber.Ctx) error {
	topics, err := h.contentService.ListTopics()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"topics": topics})
}

// CreateTopic handles POST /api/content/topics.
func (h *ContentHandler) CreateTopic(c *fiber.Ctx) error {
	var input service.CreateTopicInput
	if err := c.BodyParser(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid request body"})
	}
	topic, err := h.contentService.CreateTopic(&input)
	if err != nil {
		return mapContentErr(c, err)
	}
	return c.Status(fiber.StatusCreated).JSON(topic)
}

// UpdateTopic handles PUT /api/content/topics/:id.
func (h *ContentHandler) UpdateTopic(c *fiber.Ctx) error {
	id, ok := parseID(c, "id")
	if !ok {
		return nil
	}
	var input service.UpdateTopicInput
	if err := c.BodyParser(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid request body"})
	}
	topic, err := h.contentService.UpdateTopic(id, &input)
	if err != nil {
		return mapContentErr(c, err)
	}
	return c.JSON(topic)
}

// DeleteTopic handles DELETE /api/content/topics/:id.
func (h *ContentHandler) DeleteTopic(c *fiber.Ctx) error {
	id, ok := parseID(c, "id")
	if !ok {
		return nil
	}
	if err := h.contentService.DeleteTopic(id); err != nil {
		return mapContentErr(c, err)
	}
	return c.JSON(fiber.Map{"deleted": id})
}

// ─── Initiatives ─────────────────────────────────────────────────────────

// ListInitiatives handles GET /api/content/initiatives.
func (h *ContentHandler) ListInitiatives(c *fiber.Ctx) error {
	initiatives, err := h.contentService.ListInitiatives()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"initiatives": initiatives})
}

// CreateInitiative handles POST /api/content/initiatives.
func (h *ContentHandler) CreateInitiative(c *fiber.Ctx) error {
	var input service.CreateInitiativeInput
	if err := c.BodyParser(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid request body"})
	}
	initiative, err := h.contentService.CreateInitiative(&input)
	if err != nil {
		return mapContentErr(c, err)
	}
	return c.Status(fiber.StatusCreated).JSON(initiative)
}

// UpdateInitiative handles PUT /api/content/initiatives/:id.
func (h *ContentHandler) UpdateInitiative(c *fiber.Ctx) error {
	id, ok := parseID(c, "id")
	if !ok {
		return nil
	}
	var input service.UpdateInitiativeInput
	if err := c.BodyParser(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid request body"})
	}
	initiative, err := h.contentService.UpdateInitiative(id, &input)
	if err != nil {
		return mapContentErr(c, err)
	}
	return c.JSON(initiative)
}

// DeleteInitiative handles DELETE /api/content/initiatives/:id.
func (h *ContentHandler) DeleteInitiative(c *fiber.Ctx) error {
	id, ok := parseID(c, "id")
	if !ok {
		return nil
	}
	if err := h.contentService.DeleteInitiative(id); err != nil {
		return mapContentErr(c, err)
	}
	return c.JSON(fiber.Map{"deleted": id})
}

// ─── Resources ───────────────────────────────────────────────────────────

// ListResources handles GET /api/content/resources.
func (h *ContentHandler) ListResources(c *fiber.Ctx) error {
	resources, err := h.contentService.ListResources()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"resources": resources})
}

// CreateResource handles POST /api/content/resources.
func (h *ContentHandler) CreateResource(c *fiber.Ctx) error {
	var input service.CreateResourceInput
	if err := c.BodyParser(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid request body"})
	}
	resource, err := h.contentService.CreateResource(&input)
	if err != nil {
		return mapContentErr(c, err)
	}
	return c.Status(fiber.StatusCreated).JSON(resource)
}

// UpdateResource handles PUT /api/content/resources/:id.
func (h *ContentHandler) UpdateResource(c *fiber.Ctx) error {
	id, ok := parseID(c, "id")
	if !ok {
		return nil
	}
	var input service.UpdateResourceInput
	if err := c.BodyParser(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid request body"})
	}
	resource, err := h.contentService.UpdateResource(id, &input)
	if err != nil {
		return mapContentErr(c, err)
	}
	return c.JSON(resource)
}

// DeleteResource handles DELETE /api/content/resources/:id.
func (h *ContentHandler) DeleteResource(c *fiber.Ctx) error {
	id, ok := parseID(c, "id")
	if !ok {
		return nil
	}
	if err := h.contentService.DeleteResource(id); err != nil {
		return mapContentErr(c, err)
	}
	return c.JSON(fiber.Map{"deleted": id})
}

// ─── Regions ─────────────────────────────────────────────────────────────

// ListRegions handles GET /api/content/regions.
func (h *ContentHandler) ListRegions(c *fiber.Ctx) error {
	regions, err := h.contentService.ListRegions()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"regions": regions})
}

// CreateRegion handles POST /api/content/regions.
func (h *ContentHandler) CreateRegion(c *fiber.Ctx) error {
	var input service.CreateRegionInput
	if err := c.BodyParser(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid request body"})
	}
	region, err := h.contentService.CreateRegion(&input)
	if err != nil {
		return mapContentErr(c, err)
	}
	return c.Status(fiber.StatusCreated).JSON(region)
}

// UpdateRegion handles PUT /api/content/regions/:id.
func (h *ContentHandler) UpdateRegion(c *fiber.Ctx) error {
	id, ok := parseID(c, "id")
	if !ok {
		return nil
	}
	var input service.UpdateRegionInput
	if err := c.BodyParser(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid request body"})
	}
	region, err := h.contentService.UpdateRegion(id, &input)
	if err != nil {
		return mapContentErr(c, err)
	}
	return c.JSON(region)
}

// DeleteRegion handles DELETE /api/content/regions/:id.
func (h *ContentHandler) DeleteRegion(c *fiber.Ctx) error {
	id, ok := parseID(c, "id")
	if !ok {
		return nil
	}
	if err := h.contentService.DeleteRegion(id); err != nil {
		return mapContentErr(c, err)
	}
	return c.JSON(fiber.Map{"deleted": id})
}
