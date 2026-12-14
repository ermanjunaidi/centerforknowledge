package handlers

import (
	"github.com/gofiber/fiber/v2"

	"backend/internal/models"
	"backend/internal/repository"
)

type VisitHandler struct {
	repo *repository.VisitRepository
}

func NewVisitHandler(repo *repository.VisitRepository) *VisitHandler {
	return &VisitHandler{repo: repo}
}

// Record handles POST /api/visit. It stores one row per page view with
// only a timestamp — no IP address, location, or user agent — so the
// dashboard can show total visit counts without collecting personal data
// about visitors.
func (h *VisitHandler) Record(c *fiber.Ctx) error {
	v := &models.Visit{}
	if err := h.repo.Create(v); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	return c.JSON(fiber.Map{"ok": true})
}
