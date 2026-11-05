package handlers

import (
	"net/mail"
	"strings"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"backend/internal/models"
)

// NewsletterHandler stores sign-ups from the public "Stay Informed" form.
type NewsletterHandler struct {
	db *gorm.DB
}

// NewNewsletterHandler wires the dependencies.
func NewNewsletterHandler(db *gorm.DB) *NewsletterHandler {
	return &NewsletterHandler{db: db}
}

// Subscribe handles POST /api/newsletter {"email": "...", "lang": "en"}.
// A repeated address returns success without creating a second row, so the
// response never reveals whether an address was already subscribed.
func (h *NewsletterHandler) Subscribe(c *fiber.Ctx) error {
	var input struct {
		Email string `json:"email"`
		Lang  string `json:"lang"`
	}
	if err := c.BodyParser(&input); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid request body"})
	}
	email := strings.ToLower(strings.TrimSpace(input.Email))
	addr, err := mail.ParseAddress(email)
	if err != nil || addr.Address != email || len(email) > 254 || !strings.Contains(email[strings.LastIndex(email, "@"):], ".") {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": "invalid email address"})
	}
	sub := models.NewsletterSubscriber{Email: email, Lang: requestLang(input.Lang)}
	if err := h.db.Clauses(clause.OnConflict{DoNothing: true}).Create(&sub).Error; err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": "could not save subscription"})
	}
	return c.JSON(fiber.Map{"ok": true})
}
