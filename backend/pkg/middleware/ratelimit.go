package middleware

import (
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/limiter"
)

// ClientIP returns the visitor's address behind Cloudflare Tunnel + Traefik,
// where c.IP() is always the proxy. The backend is only reachable through
// that chain (no published port), so the forwarded headers are trusted.
// The result is copied: Fiber reuses request buffers, and the limiter keeps
// the key in its store after the request ends.
func ClientIP(c *fiber.Ctx) string {
	return strings.Clone(clientIP(c))
}

func clientIP(c *fiber.Ctx) string {
	if ip := strings.TrimSpace(c.Get("CF-Connecting-IP")); ip != "" {
		return ip
	}
	if xff := c.Get(fiber.HeaderXForwardedFor); xff != "" {
		if first, _, _ := strings.Cut(xff, ","); strings.TrimSpace(first) != "" {
			return strings.TrimSpace(first)
		}
	}
	return c.IP()
}

// RateLimit allows max requests per window per client IP, answering 429
// beyond that. Used on login/register against password guessing and
// sign-up spam.
func RateLimit(max int, window time.Duration) fiber.Handler {
	return limiter.New(limiter.Config{
		Max:          max,
		Expiration:   window,
		KeyGenerator: ClientIP,
		LimitReached: func(c *fiber.Ctx) error {
			return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
				"error": "too many attempts, please try again later",
			})
		},
	})
}
