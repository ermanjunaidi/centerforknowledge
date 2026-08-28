package routes

import (
	"github.com/gofiber/fiber/v2"

	"backend/internal/handlers"
	"backend/pkg/middleware"
)

// SetupRoutes registers all API routes.
//
// Permission layout:
//   /api/auth/*         — public + auth-protected (PostLogin reads JWT)
//   /api/auth/me        — JWT-only (any authenticated user)
//   /api/users/*        — gated per-endpoint by `users:*` permissions
//   /api/roles/*        — gated per-endpoint by `roles:*` permissions
//   /api/permissions    — `roles:read` (admin UI catalog)
func SetupRoutes(
	app *fiber.App,
	authHandler *handlers.AuthHandler,
	userHandler *handlers.UserHandler,
	roleHandler *handlers.RoleHandler,
	jwtSecret string,
) {
	api := app.Group("/api")

	resolver := func() string { return jwtSecret }

	// Public auth endpoints (register, login). No RequireAuth.
	auth := api.Group("/auth")
	auth.Post("/register", authHandler.Register)
	auth.Post("/login", authHandler.Login)

	// Protected auth endpoints (me). JWT required.
	authProtected := auth.Group("", middleware.RequireAuth(resolver))
	authProtected.Get("/me", authHandler.Me)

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
}
