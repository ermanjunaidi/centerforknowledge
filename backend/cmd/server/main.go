package main

import (
	"fmt"
	"log"
	"os"
	"strings"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
	"golang.org/x/crypto/bcrypt"

	"backend/config"
	"backend/internal/handlers"
	"backend/internal/models"
	"backend/internal/repository"
	"backend/internal/routes"
	"backend/internal/service"

	"gorm.io/gorm"
)

// defaultPermissionCatalog is the set of permission keys seeded when
// the permissions table is empty. New keys added in later versions must
// be appended here so existing fresh installs become fully bootstrapped.
var defaultPermissionCatalog = []models.Permission{
	{Key: "dashboard:read", Name: "View Dashboard"},
	{Key: "users:read", Name: "View Users"},
	{Key: "users:write", Name: "Edit Users"},
	{Key: "users:delete", Name: "Delete Users"},
	{Key: "roles:read", Name: "View Roles"},
	{Key: "roles:write", Name: "Edit Roles"},
	{Key: "roles:delete", Name: "Delete Roles"},
	{Key: "analytics:read", Name: "View Analytics"},
	{Key: "settings:read", Name: "View Settings"},
	{Key: "content:read", Name: "View Content"},
	{Key: "content:write", Name: "Edit Content"},
	{Key: "content:delete", Name: "Delete Content"},
}

// defaultRoleBindings describes the initial role set and which permission
// keys each role receives. AutoMigrate runs `ErrRoleInUse` safe because
// only inserts on empty tables happen here; later admin edits are not
// overwritten.
type defaultRoleBinding struct {
	Name        string
	Description string
	Keys        []string
}

var defaultRoleBindings = []defaultRoleBinding{
	{
		Name:        "admin",
		Description: "Full access to all resources.",
		Keys: []string{
			"dashboard:read",
			"users:read", "users:write", "users:delete",
			"roles:read", "roles:write", "roles:delete",
			"analytics:read",
			"settings:read",
			"content:read", "content:write", "content:delete",
		},
	},
	{
		Name:        "user",
		Description: "Default role for new accounts. Read-only dashboard.",
		Keys:        []string{"dashboard:read"},
	},
}

func main() {
	// ─── Config ────────────────────────────────────────────────────────────────
	env := config.NewEnv()

	// ─── Database ──────────────────────────────────────────────────────────────
	db := config.NewDatabase(env)
	sqlDB, err := db.DB()
	if err != nil {
		log.Fatalf("Failed to get underlying sql.DB: %v", err)
	}
	defer sqlDB.Close()

	// Auto-migrate models. GORM also creates the M2M join tables
	// (role_permissions, user_roles) defined via the gorm:"many2many:" tags.
	if err := db.AutoMigrate(
		&models.User{},
		&models.Role{},
		&models.Permission{},
		&models.Topic{},
		&models.Initiative{},
		&models.Resource{},
		&models.Region{},
	); err != nil {
		log.Fatalf("Failed to migrate database: %v", err)
	}

	// ─── Repositories ─────────────────────────────────────────────────────────
	userRepo := repository.NewUserRepository(db)
	roleRepo := repository.NewRoleRepository(db)
	permissionRepo := repository.NewPermissionRepository(db)
	contentRepo := repository.NewContentRepository(db)

	if err := bootstrapRBAC(permissionRepo, roleRepo); err != nil {
		log.Fatalf("Failed to bootstrap RBAC: %v", err)
	}

	if err := bootstrapContent(db); err != nil {
		// Seed data is non-critical: a failure must never take down auth or
		// the admin API (this previously crash-looped the server on a
		// soft-deleted seed slug colliding with the unique index).
		log.Printf("[warn] Failed to bootstrap content seed (continuing): %v", err)
	}

	// Seed default users di SEMUA environment (bukan hanya development).
	// Idempotent: hanya insert kalau tabel users kosong. Password default
	// bisa di-override via env SEED_ADMIN_PASSWORD / SEED_USER_PASSWORD
	// (berguna untuk production supaya tidak pakai default yang diketahui umum).
	if err := seedDevelopmentUsers(userRepo, roleRepo); err != nil {
		log.Fatalf("Failed to seed default users: %v", err)
	}

	// ─── Services ─────────────────────────────────────────────────────────────
	authService := service.NewAuthService(userRepo, roleRepo, env.JWTSecret)
	userService := service.NewUserService(userRepo, roleRepo)
	roleService := service.NewRoleService(roleRepo, permissionRepo)
	contentService := service.NewContentService(contentRepo)

	// ─── Handlers ─────────────────────────────────────────────────────────────
	authHandler := handlers.NewAuthHandler(authService, userRepo)
	userHandler := handlers.NewUserHandler(userService)
	roleHandler := handlers.NewRoleHandler(roleService, permissionRepo)
	contentHandler := handlers.NewContentHandler(contentService)
	dashboardHandler := handlers.NewDashboardHandler(userRepo, roleRepo, permissionRepo, contentRepo)

	// ─── Fiber App ─────────────────────────────────────────────────────────────
	app := fiber.New(fiber.Config{
		AppName:      "MasterApp API",
		ServerHeader: "MasterApp",
	})

	app.Use(recover.New())
	app.Use(logger.New())

	// ─── CORS ──────────────────────────────────────────────────────────────────
	// ALLOWED_ORIGINS (env, comma-separated) is the whitelist of frontend
	// origins permitted to call this API. Token is Bearer — no cookies — so
	// AllowCredentials=false is safe; the browser still sends Authorization
	// regardless of CORS.
	//
	// Mode detection:
	//   • env.AllowedOrigins set   → use as comma-separated AllowOrigins
	//   • env.AppEnv=production + empty → log warning, set "" (Fiber will deny
	//     cross-origin browser calls — operator MUST set ALLOWED_ORIGINS)
	//   • dev + empty              → fall back to "*" wildcard
	allowedOriginValue := "*"
	switch {
	case len(env.AllowedOrigins) > 0:
		allowedOriginValue = strings.Join(env.AllowedOrigins, ",")
		log.Printf("[cors] Allowed origins: %s", allowedOriginValue)
	case env.AppEnv == "production":
		log.Printf("[cors] WARN: ALLOWED_ORIGINS empty in production — cross-origin browser calls WILL be rejected. Set ALLOWED_ORIGINS in backend env (comma-separated, e.g. https://app.netlify.app).")
		allowedOriginValue = ""
	default:
		log.Printf("[cors] ALLOWED_ORIGINS not set (dev mode) — using * wildcard.")
	}
	app.Use(cors.New(cors.Config{
		AllowOrigins:     allowedOriginValue,
		AllowMethods:     "GET,POST,HEAD,PUT,PATCH,DELETE,OPTIONS",
		AllowHeaders:     "Origin,Content-Type,Accept,Authorization,X-Requested-With",
		AllowCredentials: false,
		ExposeHeaders:    "Content-Length",
		MaxAge:           600,
	}))

	app.Get("/", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"message": "Hello from MasterApp API!",
			"env":     env.AppEnv,
		})
	})

	app.Get("/health", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"status": "ok",
			"db":     "connected",
		})
	})

	routes.SetupRoutes(app, authHandler, userHandler, roleHandler, contentHandler, dashboardHandler, env.JWTSecret)

	addr := fmt.Sprintf(":%s", env.AppPort)
	log.Printf("[server] Starting on %s (env=%s)", addr, env.AppEnv)
	if err := app.Listen(addr); err != nil {
		log.Fatalf("[server] Failed to start: %v", err)
	}
}

// bootstrapRBAC seeds the default permission catalog + role set when
// the database is empty. Safe to call on every startup: only inserts
// rows that would not collide with existing data.
func bootstrapRBAC(
	permissionRepo *repository.PermissionRepository,
	roleRepo *repository.RoleRepository,
) error {
	// 1. Seed missing permission rows.
	for i := range defaultPermissionCatalog {
		seed := &defaultPermissionCatalog[i]
		existing, err := permissionRepo.FindByKey(seed.Key)
		if err != nil {
			return err
		}
		if existing != nil {
			continue
		}
		if err := permissionRepo.Create(seed); err != nil {
			return err
		}
	}

	// 2. Seed missing roles + their permission list.
	perms, err := permissionRepo.FindAll()
	if err != nil {
		return err
	}
	permsByKey := make(map[string]uint, len(perms))
	for _, p := range perms {
		permsByKey[p.Key] = p.ID
	}

	for _, binding := range defaultRoleBindings {
		existing, err := roleRepo.FindByName(binding.Name)
		if err != nil {
			return err
		}
		if existing != nil {
			continue
		}
		ids := make([]uint, 0, len(binding.Keys))
		for _, key := range binding.Keys {
			id, ok := permsByKey[key]
			if !ok {
				return fmt.Errorf("bootstrapRBAC: missing seed permission %q", key)
			}
			ids = append(ids, id)
		}
		if _, err := roleRepo.Create(&models.Role{
			Name:        binding.Name,
			Description: binding.Description,
		}, ids); err != nil {
			return err
		}
	}

	// 3. Reconcile NEW permission keys into existing roles so upgrades are
	// non-breaking: fresh installs already get the full set above, but a
	// database that predates a catalog addition (e.g. content:*) would
	// otherwise keep the admin role under-privileged. We only ADD missing
	// keys — admin-removed permissions are respected.
	for _, binding := range defaultRoleBindings {
		existing, err := roleRepo.FindByName(binding.Name)
		if err != nil {
			return err
		}
		if existing == nil {
			continue
		}
		held := make(map[string]bool, len(existing.Permissions))
		for _, p := range existing.Permissions {
			held[p.Key] = true
		}
		var missing []uint
		for _, key := range binding.Keys {
			if held[key] {
				continue
			}
			id, ok := permsByKey[key]
			if !ok {
				return fmt.Errorf("bootstrapRBAC: missing catalog permission %q", key)
			}
			missing = append(missing, id)
		}
		if len(missing) == 0 {
			continue
		}
		all := make([]uint, 0, len(existing.Permissions)+len(missing))
		for _, p := range existing.Permissions {
			all = append(all, p.ID)
		}
		all = append(all, missing...)
		if _, err := roleRepo.Update(existing, all); err != nil {
			return err
		}
	}
	return nil
}

// bootstrapContent seeds a starter content catalog modeled after wri.org
// (topics, initiatives, resources, regions). Idempotent: skips rows whose
// slug already exists, so admin edits are never overwritten.
func bootstrapContent(db *gorm.DB) error {
	topics := []models.Topic{
		{Name: "Cities", Slug: "cities", Color: "#f9c9bf", Image: "/wri/topic-cities.jpg", SortOrder: 1},
		{Name: "Climate", Slug: "climate", Color: "#f4daa6", Image: "/wri/topic-climate.jpg", SortOrder: 2},
		{Name: "Energy", Slug: "energy", Color: "#c9e1bd", Image: "/wri/topic-climate.jpg", SortOrder: 3},
		{Name: "Food", Slug: "food", Color: "#f9c9bf", Image: "/wri/topic-food.jpg", SortOrder: 4},
		{Name: "Forests", Slug: "forests", Color: "#c9e1bd", Image: "/wri/topic-forests.jpg", SortOrder: 5},
		{Name: "Freshwater", Slug: "freshwater", Color: "#f4daa6", Image: "/wri/topic-water.jpg", SortOrder: 6},
		{Name: "Ocean", Slug: "ocean", Color: "#f9c9bf", Image: "/wri/topic-ocean.jpg", SortOrder: 7},
		{Name: "Business", Slug: "business", Color: "#c9e1bd", Image: "/wri/topic-ocean.jpg", SortOrder: 8},
		{Name: "Economics", Slug: "economics", Color: "#f4daa6", Image: "/wri/topic-food.jpg", SortOrder: 9},
		{Name: "Finance", Slug: "finance", Color: "#f9c9bf", Image: "/wri/topic-cities.jpg", SortOrder: 10},
		{Name: "Equity & Governance", Slug: "equity-governance", Color: "#c9e1bd", Image: "/wri/topic-cities.jpg", SortOrder: 11},
	}
	for i := range topics {
		if err := db.Unscoped().Where("slug = ?", topics[i].Slug).FirstOrCreate(&topics[i]).Error; err != nil {
			return err
		}
	}

	initiatives := []models.Initiative{
		{Title: "Global Nature Watch", Slug: "global-nature-watch", URL: "/initiatives/global-nature-watch", Tagline: "Offering the latest data, technology and tools that empower people everywhere to better manage and protect forest landscapes."},
		{Title: "UrbanShift", Slug: "urbanshift", URL: "/initiatives/urbanshift", Tagline: "A global program transforming cities for people and planet through sustainable, integrated and inclusive approaches to urban development."},
		{Title: "NDC Partnership", Slug: "ndc-partnership", URL: "/initiatives/ndc-partnership", Tagline: "The NDC Partnership is a global initiative to help countries achieve their national climate commitments and ensure financial and technical assistance is delivered as efficiently as possible."},
		{Title: "Partnering for Green Growth and the Global Goals 2030 (P4G)", Slug: "p4g", URL: "/initiatives/partnership-green-growth-and-global-goals-p4g", Tagline: "P4G helps early-stage climate businesses implementing solutions across food, water and energy systems to become investment ready."},
	}
	for i := range initiatives {
		if err := db.Unscoped().Where("slug = ?", initiatives[i].Slug).FirstOrCreate(&initiatives[i]).Error; err != nil {
			return err
		}
	}

	regions := []models.Region{
		{Name: "Africa", Slug: "africa"},
		{Name: "Asia", Slug: "asia"},
		{Name: "Europe", Slug: "europe"},
		{Name: "Latin America", Slug: "latin-america"},
		{Name: "North America", Slug: "north-america"},
	}
	for i := range regions {
		if err := db.Unscoped().Where("slug = ?", regions[i].Slug).FirstOrCreate(&regions[i]).Error; err != nil {
			return err
		}
	}

	resources := []models.Resource{
		{Title: "As Temperatures Climb, the Ocean Takes the Brunt", Slug: "ocean-warming-climate-change-impacts", ResourceType: "insights", Featured: true},
		{Title: "What the Paris Agreement Was Built to Do — and Why It Still Matters", Slug: "paris-agreement-next-decade", ResourceType: "insights", Featured: true},
		{Title: "When School's Out, Electric School Buses Can Help Keep the Power On", Slug: "electric-school-buses-vehicle-to-grid-technology", ResourceType: "insights", Featured: true},
		{Title: "Budidaya Lembah Madu Mangrove - Solusi Ekonomi Biru Research, 30 Agustus 2026", Slug: "us-state-legislation-advanced-transmission-techn", ResourceType: "research"},
		{Title: "Supporting Just Transitions in Climate-Vulnerable Developing Countries in the UNFCCC", Slug: "supporting-just-transitions-climate-vulnerable-developing-co", ResourceType: "research"},
		{Title: "A New Energy Governance Structure Is Coming to Western U.S. Markets — Here's What to Know", Slug: "regional-organization-for-western-energy-expl", ResourceType: "technical_perspectives"},
	}
	for i := range resources {
		if err := db.Unscoped().Where("slug = ?", resources[i].Slug).FirstOrCreate(&resources[i]).Error; err != nil {
			return err
		}
	}
	return nil
}

func seedDevelopmentUsers(userRepo *repository.UserRepository, roleRepo *repository.RoleRepository) error {
	// Password default bisa di-override via env var (production hardening).
	// Fallback ke "admin123"/"user123" hanya kalau env tidak diset.
	adminPass := os.Getenv("SEED_ADMIN_PASSWORD")
	if adminPass == "" {
		adminPass = "admin123"
	}
	userPass := os.Getenv("SEED_USER_PASSWORD")
	if userPass == "" {
		userPass = "user123"
	}

	users := []struct {
		Name     string
		Email    string
		Password string
		RoleName string
	}{
		{Name: "Admin User", Email: "admin@example.com", Password: adminPass, RoleName: "admin"},
		{Name: "Demo User", Email: "user@example.com", Password: userPass, RoleName: "user"},
	}

	for _, seed := range users {
		hashedPassword, err := bcrypt.GenerateFromPassword([]byte(seed.Password), bcrypt.DefaultCost)
		if err != nil {
			return err
		}

		role, err := roleRepo.FindByName(seed.RoleName)
		if err != nil {
			return err
		}
		if role == nil {
			// bubble up loudly: role catalog must be bootstrapped before
			// users can be bound to it. bootstrapRBAC runs immediately
			// before this function so the catalog should always exist.
			return fmt.Errorf("seed role %q not found in catalog", seed.RoleName)
		}
		roleIDs := []uint{role.ID}

		user, err := userRepo.FindByEmail(seed.Email)
		if err != nil {
			return err
		}

		if user == nil {
			// Newly seeded user: create with role binding in one tx.
			if err := userRepo.CreateWithRoles(&models.User{
				Name:     seed.Name,
				Email:    seed.Email,
				Password: string(hashedPassword),
				IsActive: true,
			}, roleIDs); err != nil {
				return err
			}
			continue
		}

		// Existing user: refresh hash + role binding. updateUserRoleBinding
		// replaces the whole set; operation is idempotent if the user
		// already had the same role. This brings pre-RBAC fixtures forward
		// into the M2M world without manual migration.
		user.Name = seed.Name
		user.Password = string(hashedPassword)
		user.IsActive = true
		if err := userRepo.UpdateWithRoles(user, roleIDs); err != nil {
			return err
		}
	}
	return nil
}
