package routes

import (
	"time"

	"github.com/gofiber/fiber/v2"

	"backend/internal/handlers"
	"backend/pkg/middleware"
)

// SetupRoutes registers all API routes.
//
// Permission layout:
//
//	/api/auth/*           — public + auth-protected (PostLogin reads JWT)
//	/api/auth/me          — JWT-only (any authenticated user)
//	/api/dashboard/*      — gated by `dashboard:read`
//	/api/users/*          — gated per-endpoint by `users:*` permissions
//	/api/roles/*          — gated per-endpoint by `roles:*` permissions
//	/api/permissions      — `roles:read` (admin UI catalog)
//	/api/content/*        — gated per-endpoint by `content:*` permissions
//	/api/site             — public landing-page bundle (no auth)
//	/api/newsletter       — public newsletter sign-up (rate-limited)
//	/api/settings/*       — landing copy/nav editor; `settings:read` / `settings:write`
//	/api/media/:filename  — public image files from uploads dir; write/delete
//	                        reuse `content:*` permissions
func SetupRoutes(
	app *fiber.App,
	authHandler *handlers.AuthHandler,
	userHandler *handlers.UserHandler,
	roleHandler *handlers.RoleHandler,
	contentHandler *handlers.ContentHandler,
	dashboardHandler *handlers.DashboardHandler,
	siteHandler *handlers.SiteHandler,
	mediaHandler *handlers.MediaHandler,
	newsletterHandler *handlers.NewsletterHandler,
	visitHandler *handlers.VisitHandler,
	jwtSecret string,
) {
	api := app.Group("/api")

	// Public website bundle for the landing page: site copy/settings plus
	// the topics / initiatives / resources / regions catalog.
	api.Get("/site", siteHandler.Site)
	// Public newsletter sign-up (footer "Stay Informed" form).
	api.Post("/newsletter", middleware.RateLimit(5, time.Hour), newsletterHandler.Subscribe)
	// Anonymous page-view counter (no PII stored).
	api.Post("/visit", middleware.RateLimit(60, time.Hour), visitHandler.Record)

	resolver := func() string { return jwtSecret }

	// Public auth endpoints (register, login). No RequireAuth.
	auth := api.Group("/auth")
	// Rate-limited per client IP: password guessing / sign-up spam.
	auth.Post("/register", middleware.RateLimit(5, time.Hour), authHandler.Register)
	auth.Post("/login", middleware.RateLimit(10, 15*time.Minute), authHandler.Login)

	// Protected auth endpoints (me, change-password). JWT required.
	// change-password intentionally has NO RequirePermission: any
	// authenticated user may rotate their own password (actor id comes
	// from the token, never the body).
	authProtected := auth.Group("", middleware.RequireAuth(resolver))
	authProtected.Get("/me", authHandler.Me)
	authProtected.Post("/change-password", authHandler.ChangePassword)

	// ─── Media (uploaded images on disk under MEDIA_DIR) ───────────────
	// GET is public: landing-page <img> tags cannot send an Authorization
	// header. Upload/delete ride the same content:* permissions as the
	// catalog forms that reference the images.
	media := api.Group("/media")
	media.Get("/:filename", mediaHandler.Serve)
	mediaWrite := media.Group("", middleware.RequireAuth(resolver))
	mediaWrite.Post("/", middleware.RequirePermission("content:write"), mediaHandler.Upload)
	mediaWrite.Delete("/:filename", middleware.RequirePermission("content:delete"), mediaHandler.Delete)

	// ─── Dashboard (admin-only, dashboard:read) ──────────────────────
	dash := api.Group("/dashboard", middleware.RequireAuth(resolver))
	dash.Get("/summary", middleware.RequirePermission("dashboard:read"), dashboardHandler.Summary)

	// ─── Users (admin-only via permission keys) ───────────────────────
	users := api.Group("/users", middleware.RequireAuth(resolver))
	users.Get("/", middleware.RequirePermission("users:read"), userHandler.ListUsers)
	users.Get("/:id", middleware.RequirePermission("users:read"), userHandler.GetUser)
	users.Put("/:id", middleware.RequirePermission("users:write"), userHandler.UpdateUser)
	users.Delete("/:id", middleware.RequirePermission("users:delete"), userHandler.DeleteUser)

	// ─── Roles + Permissions catalog ─────────────────────────────────
	roles := api.Group("/roles", middleware.RequireAuth(resolver))
	roles.Get("/", middleware.RequirePermission("roles:read"), roleHandler.ListRoles)
	roles.Post("/", middleware.RequirePermission("roles:write"), roleHandler.CreateRole)
	roles.Put("/:id", middleware.RequirePermission("roles:write"), roleHandler.UpdateRole)
	roles.Delete("/:id", middleware.RequirePermission("roles:delete"), roleHandler.DeleteRole)

	perms := api.Group("/permissions", middleware.RequireAuth(resolver))
	perms.Get("/", middleware.RequirePermission("roles:read"), roleHandler.ListPermissions)

	// ─── Content catalog (admin CRUD) ────────────────────────────────
	content := api.Group("/content", middleware.RequireAuth(resolver))

	topics := content.Group("/topics")
	topics.Get("/", middleware.RequirePermission("content:read"), contentHandler.ListTopics)
	topics.Post("/", middleware.RequirePermission("content:write"), contentHandler.CreateTopic)
	topics.Put("/:id", middleware.RequirePermission("content:write"), contentHandler.UpdateTopic)
	topics.Delete("/:id", middleware.RequirePermission("content:delete"), contentHandler.DeleteTopic)

	initiatives := content.Group("/initiatives")
	initiatives.Get("/", middleware.RequirePermission("content:read"), contentHandler.ListInitiatives)
	initiatives.Post("/", middleware.RequirePermission("content:write"), contentHandler.CreateInitiative)
	initiatives.Put("/:id", middleware.RequirePermission("content:write"), contentHandler.UpdateInitiative)
	initiatives.Delete("/:id", middleware.RequirePermission("content:delete"), contentHandler.DeleteInitiative)

	resources := content.Group("/resources")
	resources.Get("/", middleware.RequirePermission("content:read"), contentHandler.ListResources)
	resources.Post("/", middleware.RequirePermission("content:write"), contentHandler.CreateResource)
	resources.Put("/:id", middleware.RequirePermission("content:write"), contentHandler.UpdateResource)
	resources.Delete("/:id", middleware.RequirePermission("content:delete"), contentHandler.DeleteResource)

	regions := content.Group("/regions")
	regions.Get("/", middleware.RequirePermission("content:read"), contentHandler.ListRegions)
	regions.Post("/", middleware.RequirePermission("content:write"), contentHandler.CreateRegion)
	regions.Put("/:id", middleware.RequirePermission("content:write"), contentHandler.UpdateRegion)
	regions.Delete("/:id", middleware.RequirePermission("content:delete"), contentHandler.DeleteRegion)

	// ─── Site settings (landing copy, nav, footer) ───────────────────
	settings := api.Group("/settings", middleware.RequireAuth(resolver))
	settings.Get("/", middleware.RequirePermission("settings:read"), siteHandler.ListSettings)
	settings.Put("/:key", middleware.RequirePermission("settings:write"), siteHandler.UpdateSetting)
}
