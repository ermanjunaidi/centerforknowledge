package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"strings"
	"time"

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
	{Key: "settings:write", Name: "Edit Settings"},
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
			"settings:read", "settings:write",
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
		&models.SiteSetting{},
		&models.NewsletterSubscriber{},
		&models.Visit{},
	); err != nil {
		log.Fatalf("Failed to migrate database: %v", err)
	}

	// ─── Repositories ─────────────────────────────────────────────────────────
	userRepo := repository.NewUserRepository(db)
	roleRepo := repository.NewRoleRepository(db)
	permissionRepo := repository.NewPermissionRepository(db)
	contentRepo := repository.NewContentRepository(db)
	settingRepo := repository.NewSettingRepository(db)
	visitRepo := repository.NewVisitRepository(db)

	if err := bootstrapRBAC(permissionRepo, roleRepo); err != nil {
		log.Fatalf("Failed to bootstrap RBAC: %v", err)
	}

	if err := bootstrapContent(db); err != nil {
		// Seed data is non-critical: a failure must never take down auth or
		// the admin API (this previously crash-looped the server on a
		// soft-deleted seed slug colliding with the unique index).
		log.Printf("[warn] Failed to bootstrap content seed (continuing): %v", err)
	}

	if err := bootstrapSettings(db); err != nil {
		log.Printf("[warn] Failed to bootstrap site settings seed (continuing): %v", err)
	}

	if err := bootstrapTranslations(db); err != nil {
		log.Printf("[warn] Failed to bootstrap Indonesian translations (continuing): %v", err)
	}

	// Seed default users hanya pada instalasi baru (tabel users kosong).
	// Password dari env SEED_ADMIN_PASSWORD / SEED_USER_PASSWORD (wajib di
	// production). Akun yang sudah ada tidak ditimpa — lihat seedDevelopmentUsers.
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
	dashboardHandler := handlers.NewDashboardHandler(userRepo, roleRepo, permissionRepo, contentRepo, visitRepo)
	visitHandler := handlers.NewVisitHandler(visitRepo)
	siteHandler := handlers.NewSiteHandler(settingRepo, contentRepo)
	newsletterHandler := handlers.NewNewsletterHandler(db)
	// Uploaded images live on disk under MEDIA_DIR (default uploads/media —
	// git-ignored), bind-mounted with the backend folder so they survive
	// container rebuilds.
	if err := os.MkdirAll(env.MediaDir, 0o755); err != nil {
		log.Fatalf("Failed to create media dir %s: %v", env.MediaDir, err)
	}
	if abs, err := filepath.Abs(env.MediaDir); err == nil {
		log.Printf("[media] Uploads directory: %s", abs)
	}
	mediaHandler := handlers.NewMediaHandler(env.MediaDir)

	// ─── Fiber App ─────────────────────────────────────────────────────────────
	app := fiber.New(fiber.Config{
		AppName:      "MasterApp API",
		ServerHeader: "MasterApp",
		// Default 4 MiB is too small for the 10 MB image upload budget
		// enforced in MediaHandler.
		BodyLimit: 10 << 20,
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

	routes.SetupRoutes(app, authHandler, userHandler, roleHandler, contentHandler, dashboardHandler, siteHandler, mediaHandler, newsletterHandler, visitHandler, env.JWTSecret)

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

// bootstrapContent seeds the CKI landing-page catalog (topics, initiatives,
// resources, regions). Mirrors migrations/002_cki_content.sql so fresh
// installs and migrated databases converge on the same rows. Idempotent:
// skips rows whose slug already exists, so admin edits are never overwritten.
func bootstrapContent(db *gorm.DB) error {
	// Seed order matters: topics must exist before resolveTopicSlug is used
	// to link initiatives and resources.
	topics := []models.Topic{
		{Name: "Kesehatan Publik", Slug: "kesehatan-publik", Color: "#cde3c4", Image: "", Alt: "Children biking in line on streets of Calle Colombia.", Display: "tile", SortOrder: 1},
		{Name: "Climate", Slug: "climate", Color: "#fbe8be", Image: "", Alt: "climate-flooding-city-bike", Display: "tile", SortOrder: 2},
		{Name: "Ruang Publik", Slug: "ruang-publik", Color: "#cde3c4", Image: "", Alt: "Cycle rickshaw walking in Keoladeo Ghana National Park in Bharatpur, India", Display: "tile", SortOrder: 3},
		{Name: "Business", Slug: "business", Display: "link", SortOrder: 4},
		{Name: "Economics", Slug: "economics", Display: "link", SortOrder: 5},
		{Name: "Finance", Slug: "finance", Display: "link", SortOrder: 6},
		{Name: "Equity & Governance", Slug: "equity-governance", Display: "link", SortOrder: 7},
		{Name: "Buku", Slug: "buku", Display: "hidden", SortOrder: 8},
		{Name: "Health", Slug: "health", Display: "hidden", SortOrder: 9},
		{Name: "Cities", Slug: "cities", Display: "hidden", SortOrder: 10},
		{Name: "Forests", Slug: "forests", Display: "hidden", SortOrder: 11},
	}
	// Each catalog is seeded only while its table is empty (fresh install).
	// Matching by slug on every start re-created rows the admin had renamed
	// (e.g. topic slug "kesehatan-publik" → "Public Health"), which showed up
	// as duplicate topic tiles on the landing page.
	isEmpty := func(model any) (bool, error) {
		var n int64
		err := db.Unscoped().Model(model).Count(&n).Error
		return n == 0, err
	}
	seedAll := func(model any, create func() error) error {
		empty, err := isEmpty(model)
		if err != nil || !empty {
			return err
		}
		return create()
	}

	if err := seedAll(&models.Topic{}, func() error { return db.Create(&topics).Error }); err != nil {
		return err
	}

	resolveTopicSlug := func(slug string) *uint {
		var topic models.Topic
		if err := db.Unscoped().Where("slug = ?", slug).First(&topic).Error; err != nil {
			return nil
		}
		return &topic.ID
	}

	initiatives := []models.Initiative{
		{
			Title:   "Kolaborasi Universitas",
			Slug:    "kolaborasi-universitas",
			Tagline: "Kami membangun kemitraan riset jangka panjang dengan perguruan tinggi untuk menjawab persoalan nyata di lapangan—dari kesetaraan akses layanan dasar, konservasi mangrove, hingga pengendalian malaria. Bersama Universitas Diponegoro, riset tidak berhenti di jurnal, tapi menjadi dasar kebijakan dan aksi bersama masyarakat. Program: EQUITY, RKU Madu Mangrove, RKU Malaria",
			URL:     "/initiatives/global-nature-watch",
			Image:   "/api/media/project-universitas.jpg",
			Alt:     "Fork in the road",
			TopicID: resolveTopicSlug("forests"),
		},
		{
			Title:   "RAGA",
			Slug:    "raga",
			Tagline: "RAGA (Ruang Aman untuk Gerakan Advokasi) membangun ruang aman digital bagi pembela hak asasi manusia perempuan di Jawa Tengah dan Jogjakarta. Program ini memperkuat kapasitas keamanan digital agar suara pembela HAM tetap hadir tanpa rasa takut. Wilayah: Semarang, Mitra: LRC-KJHAM",
			URL:     "/initiatives/urbanshift",
			Image:   "/api/media/project-raga.jpg",
			Alt:     "early in the morning in the best light in Havana",
			TopicID: resolveTopicSlug("cities"),
		},
		{
			Title:   "Pantau Bareng JIIPE",
			Slug:    "pantau-bareng-jiipe",
			Tagline: "Bersama warga Desa Manyarejo, Gresik, kami membangun sistem pemantauan lingkungan berbasis warga (citizen science) di sekitar kawasan industri smelter tembaga JIIPE. Data yang dikumpulkan menjadi dasar forum advokasi warga, GIRI, untuk mendorong akuntabilitas lingkungan dan kesehatan. Wilayah: Gresik, Konsorsium: PATTIRO Gresik, CKI",
			URL:     "/initiatives/ndc-partnership",
			Image:   "/api/media/project-jiipe.jpg",
			Alt:     "Man in rural landscape looking at solar panel",
			TopicID: resolveTopicSlug("climate"),
		},
		{
			Title:   "Climate Citizen Assembly",
			Slug:    "climate-citizen-assembly",
			Tagline: "Melalui Musyawarah Warga Brebes, kami menghadirkan model demokrasi partisipatif untuk merumuskan solusi iklim dan pertanian regeneratif bersama 60 warga—mayoritas kelompok rentan dan generasi muda. Sebuah ruang di mana warga, bukan hanya pemerintah, ikut menentukan arah kebijakan. Wilayah: Brebes, Pendanaan: People Powered",
			URL:     "/initiatives/partnership-green-growth-and-global-goals-p4g",
			Image:   "/api/media/project-assembly.jpg",
			Alt:     "Woman and man installing a solar panel",
			TopicID: resolveTopicSlug("finance"),
		},
	}
	if err := seedAll(&models.Initiative{}, func() error { return db.Create(&initiatives).Error }); err != nil {
		return err
	}

	regions := []models.Region{
		{Name: "Brebes", Slug: "brebes"},
		{Name: "Semarang", Slug: "semarang"},
		{Name: "Gresik", Slug: "gresik"},
	}
	if err := seedAll(&models.Region{}, func() error { return db.Create(&regions).Error }); err != nil {
		return err
	}

	timePtr := func(y int, m time.Month, d int) *time.Time {
		t := time.Date(y, m, d, 0, 0, 0, 0, time.UTC)
		return &t
	}
	// Data artikel research di bawah adalah PUBLIKASI ASLI (bukan dummy):
	// penulis, jurnal, DOI, dan link diambil dari halaman resmi jurnal/
	// penerbit (IJERE, JRST, Cogent Education, Atlantis Press). Jumlah sitasi
	// mengikuti Google Scholar pada saat data diambil dan bisa diedit lewat
	// Admin Dashboard → Content → Resources tanpa di-overwrite seed.
	resources := []models.Resource{
		{
			Title:         "Budidaya Lembah Madu Mangrove - Solusi Ekonomi Biru Research",
			Slug:          "budidaya-lembah-madu-mangrove",
			ResourceType:  "research",
			Featured:      true,
			PublishedDate: timePtr(2026, time.August, 30),
			TopicID:       resolveTopicSlug("buku"),
		},
		{
			Title:         "Citizen Assembly: Transformasi Forum Multipihak di Brebes dan Gresik",
			Slug:          "citizen-assembly-brebes-gresik",
			ResourceType:  "insights",
			Featured:      true,
			PublishedDate: timePtr(2026, time.August, 15),
			TopicID:       resolveTopicSlug("climate"),
		},
		{
			Title:         "Peta Demam Berdarah: Pendekatan Studi Kasus",
			Slug:          "peta-demam-darah-studi-kasus",
			ResourceType:  "research",
			Featured:      true,
			PublishedDate: timePtr(2026, time.August, 20),
			TopicID:       resolveTopicSlug("health"),
		},
		// Artikel publikasi asli untuk halaman /research (gaya Google Scholar).
		// Bisa diedit/dihapus lewat Admin Dashboard → Content → Resources.
		{
			Title:         "Research trend on TPACK through bibliometric analysis (2015-2019).",
			Slug:          "research-trend-on-tpack-through-bibliometric-analysis-2015-2019",
			ResourceType:  "research",
			Summary:       "This paper aims to analyze the scientific trend of research on Technological Pedagogical Content Knowledge (TPACK) through bibliometric study and explore how the contribution of related …",
			PublishedDate: timePtr(2021, time.December, 1),
			Authors:       "N Suprapto, S Sukarmin, RP Puspitawati, E Erman, D Savitri, CH Ku, H Mubarok",
			Journal:       "International journal of evaluation and research in education",
			DOI:           "10.11591/ijere.v10i4.22062",
			SourceURL:     "https://ijere.iaescore.com/index.php/IJERE/article/view/22062",
			Citations:     93,
			VersionsCount: 4,
		},
		{
			Title:         "Factors contributing to students' misconceptions in learning covalent bonds",
			Slug:          "factors-contributing-to-students-misconceptions-in-learning-covalent-bonds",
			ResourceType:  "research",
			Summary:       "This study aims to identify students' misconceptions regarding covalent bonds. Seventy-seven graduate students in the middle of Indonesia participated in the study. Data were …",
			PublishedDate: timePtr(2017, time.April, 1),
			Authors:       "E Erman",
			Journal:       "Journal of Research in Science Teaching",
			DOI:           "10.1002/tea.21375",
			SourceURL:     "https://doi.org/10.1002/tea.21375",
			Citations:     162,
		},
		{
			Title:         "Examining environmental education content on Indonesian Islamic religious curriculum and its implementation in life",
			Slug:          "examining-environmental-education-content-on-indonesian-islamic-religious-curriculum",
			ResourceType:  "research",
			Summary:       "Damage to the natural environment (floods, pollution) and social (decreased manners) becomes the focus of education to reduce its bad impact. Prevention of damage to the natural …",
			PublishedDate: timePtr(2022, time.February, 1),
			Authors:       "N Wakhidah, E Erman",
			Journal:       "Cogent Education",
			DOI:           "10.1080/2331186X.2022.2034244",
			SourceURL:     "https://www.tandfonline.com/doi/full/10.1080/2331186X.2022.2034244",
			Citations:     120,
		},
		{
			Title:         "STEAM-integrated project based learning models: Alternative to improve 21st century skills",
			Slug:          "steam-integrated-project-based-learning-models-alternative-to-improve-21st-century-skills",
			ResourceType:  "research",
			Summary:       "Education in Curriculum 2013 has to create and design learning for the 21 st century. 21st-century skills have to possess critical thinking, problem-solving, creativity, collaboration, …",
			PublishedDate: timePtr(2022, time.January, 4),
			Authors:       "Z Zayyinah, E Erman, ZAI Supardi, E Hariyono, BK Prahani",
			Journal:       "Atlantis Press (SEADR-STEACH 2021)",
			DOI:           "10.2991/assehr.k.211229.039",
			SourceURL:     "https://www.atlantis-press.com/proceedings/seadr-steach-21/125968020",
			Citations:     112,
		},
	}
	if err := seedAll(&models.Resource{}, func() error { return db.Create(&resources).Error }); err != nil {
		return err
	}

	// Database lama yang sudah berisi artikel dengan slug dummy-* dipindahkan
	// ke slug final + isi metadata asli (idempotent: dilewati bila slug final
	// sudah ada, sehingga admin edit tidak pernah ditimpa).
	if err := migrateScholarMetadata(db); err != nil {
		return err
	}
	return nil
}

// migrateScholarMetadata backfills scholar metadata (authors, journal, DOI,
// source_url, citations, versions_count) untuk artikel research yang sudah
// ada di database sebelum kolom metadata ditambahkan, dan sekaligus
// mengganti slug "dummy-*" menjadi slug final yang digunakan seed baru.
// Idempotent: slug final yang sudah ada akan melewati migrasi.
func migrateScholarMetadata(db *gorm.DB) error {
	type scholarSeed struct {
		dummySlug string
		finalSlug string
		authors   string
		journal   string
		doi       string
		source    string
		citations int
		versions  int
	}
	seedFor := func(dummy, final, authors, journal, doi, source string, cite, vers int) scholarSeed {
		return scholarSeed{
			dummySlug: dummy, finalSlug: final,
			authors: authors, journal: journal, doi: doi, source: source,
			citations: cite, versions: vers,
		}
	}
	seeds := []scholarSeed{
		seedFor("dummy-tpack-bibliometric-analysis",
			"research-trend-on-tpack-through-bibliometric-analysis-2015-2019",
			"N Suprapto, S Sukarmin, RP Puspitawati, E Erman, D Savitri, CH Ku, H Mubarok",
			"International journal of evaluation and research in education",
			"10.11591/ijere.v10i4.22062",
			"https://ijere.iaescore.com/index.php/IJERE/article/view/22062",
			93, 4),
		seedFor("dummy-misconceptions-covalent-bonds",
			"factors-contributing-to-students-misconceptions-in-learning-covalent-bonds",
			"E Erman",
			"Journal of Research in Science Teaching",
			"10.1002/tea.21375",
			"https://doi.org/10.1002/tea.21375",
			162, 0),
		seedFor("dummy-environmental-education-curriculum",
			"examining-environmental-education-content-on-indonesian-islamic-religious-curriculum",
			"N Wakhidah, E Erman",
			"Cogent Education",
			"10.1080/2331186X.2022.2034244",
			"https://www.tandfonline.com/doi/full/10.1080/2331186X.2022.2034244",
			120, 0),
		seedFor("dummy-steam-pbl-21st-century-skills",
			"steam-integrated-project-based-learning-models-alternative-to-improve-21st-century-skills",
			"Z Zayyinah, E Erman, ZAI Supardi, E Hariyono, BK Prahani",
			"Atlantis Press (SEADR-STEACH 2021)",
			"10.2991/assehr.k.211229.039",
			"https://www.atlantis-press.com/proceedings/seadr-steach-21/125968020",
			112, 0),
	}
	for i := range seeds {
		s := &seeds[i]
		var count int64
		if err := db.Unscoped().Model(&models.Resource{}).
			Where("slug = ?", s.finalSlug).Count(&count).Error; err != nil {
			return err
		}
		if count > 0 {
			continue // sudah dimigrasi sebelumnya / admin sudah klik save
		}
		if err := db.Unscoped().Model(&models.Resource{}).
			Where("slug = ?", s.dummySlug).
			Updates(map[string]any{
				"slug":           s.finalSlug,
				"authors":        s.authors,
				"journal":        s.journal,
				"doi":            s.doi,
				"source_url":     s.source,
				"citations":      s.citations,
				"versions_count": s.versions,
			}).Error; err != nil {
			return err
		}
	}
	return nil
}

// bootstrapSettings seeds the site_settings key/value store (mirrors
// migrations/002_cki_content.sql): every piece of landing-page copy and
// navigation that has no natural table. Values are JSON documents; the
// public /api/site bundle embeds them verbatim, so the frontend can consume
// any shape without schema changes. Idempotent: existing keys are skipped,
// so admin/DBA edits are never overwritten on restart.
func bootstrapSettings(db *gorm.DB) error {
	link := func(label, href string) map[string]any {
		return map[string]any{"label": label, "href": href}
	}
	settings := map[string]any{
		"site": map[string]any{
			"name":           "CKI",
			"fullName":       "Center for Knowledge Indonesia",
			"tagline":        "Center for Knowledge Indonesia",
			"heroIntro":      "Building Knowledge Sector",
			"heroTitleStart": "Membangun ",
			"heroTitleLink":  "Sektor Pengetahuan",
			"heroTitleEnd":   " yang berdampak untuk Lingkungan Hidup dan Kesehatan Publik",
			"heroImage":      "/api/media/java-map.svg",
			"heroImageAlt":   "Peta Pulau Jawa dengan batas provinsi dan wilayah program CKI",
			"copyright":      "Center For Knowledge Indonesia",
		},
		"nav.primary": []map[string]any{
			link("Research", "/research"),
			link("Data", "/data"),
			link("Insights", "/insights"),
		},
		"nav.secondary": []map[string]any{
			link("Our Approach", "/our-approach"),
			link("Our Work", "/our-work"),
		},
		"nav.donate":        link("Donate", ""), // link kosong = tombol disembunyikan
		"nav.quick":         []map[string]any{},
		"nav.filter_topics": []map[string]any{},
		"home.hero_insights": []map[string]any{
			{"url": "/insights/super-el-nino-impacts-explained"},
			{"url": "/insights/growing-water-risks-food-crops"},
		},
		"home.what_we_do":     "Pengetahuan hanya berarti bila membawa perubahan. CKI hadir untuk menjembatani riset, data, dan kerja lapangan menjadi kebijakan dan aksi nyata—bersama pemerintah daerah, organisasi masyarakat sipil, akademisi, dan komunitas di berbagai wilayah Indonesia. Kami bekerja lintas isu, dari ketahanan lingkungan hingga kesehatan masyarakat, dengan satu prinsip yang sama: pengetahuan harus berpihak pada yang paling terdampak.",
		"home.projects_intro": "CKI bekerja bersama beragam pemangku kepentingan—universitas, pemerintah daerah, organisasi masyarakat sipil, dan komunitas—untuk membangun jalan menuju tata kelola pengetahuan yang inklusif, berkeadilan, dan berdampak nyata bagi lingkungan serta kesehatan, sesuai konteks lokal masing-masing wilayah. Kenali lebih jauh program dan inisiatif kami.",
		"home.global_reach": map[string]any{
			"title":    "Wilayah Kerja",
			"intro":    "Meski tim CKI masih kecil, kami memilih untuk memusatkan kerja pada wilayah dengan potensi dampak terbesar. Wilayah fokus kami adalah rumah bagi kelompok masyarakat paling rentan, menyimpan ekosistem pesisir yang vital, sekaligus berada di titik temu antara pertumbuhan industri dan risiko lingkungan yang akan terus meningkat dalam beberapa tahun mendatang. Saat ini kami menjalankan program di Kabupaten Brebes, Kota Semarang, dan Kabupaten Gresik—tiga wilayah di pesisir utara Jawa yang mewakili tantangan iklim, keadilan sosial, dan tata kelola lingkungan yang saling berkaitan. Kami bekerja bersama universitas, pemerintah daerah, dan organisasi masyarakat sipil di setiap wilayah untuk memastikan setiap program berakar pada konteks setempat.",
			"mapImage": "/api/media/java-map.svg",
			"mapAlt":   "Peta Pulau Jawa dengan batas provinsi dan wilayah program CKI",
		},
		"home.how_you_can_help": map[string]any{
			"title":         "",
			"description":   "",
			"cta":           "Donate",
			"ctaHref":       "",
			"secondary":     "Ways to Give",
			"secondaryHref": "",
		},
		"home.stay_informed": map[string]any{
			"title":  "Stay Informed",
			"submit": "Submit",
		},
		"footer": map[string]any{
			"main": []map[string]any{
				link("Research", "/research"),
				link("Data", "/data"),
				link("Initiatives", "/initiatives"),
				link("Insights", "/insights"),
			},
			"ourWork": link("Our Work", "/our-work"),
			"regions": []map[string]any{
				link("Brebes", "/initiatives/climate-citizen-assembly"),
				link("Semarang", "/initiatives/raga"),
				link("Gresik", "/initiatives/pantau-bareng-jiipe"),
			},
			"topics": []map[string]any{
				link("Kesehatan Publik", "/research"),
				link("Climate", "/research"),
				link("Ruang Publik", "/research"),
			},
			"centers":    []map[string]any{},
			"offices":    []map[string]any{},
			"additional": []map[string]any{},
		},
	}
	for key, value := range settings {
		var existing models.SiteSetting
		err := db.Where("key = ?", key).First(&existing).Error
		if err == nil {
			continue
		}
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			return err
		}
		raw, err := json.Marshal(value)
		if err != nil {
			return err
		}
		if err := db.Create(&models.SiteSetting{Key: key, Value: string(raw)}).Error; err != nil {
			return err
		}
	}
	return nil
}

// i18nMigratedKey marks that bootstrapTranslations already ran (keys starting
// with "_" are hidden from /api/site and the admin Settings editor).
const i18nMigratedKey = "_i18n_migrated"

// bootstrapTranslations runs ONCE when multi-language support is introduced.
// Existing copy was written mostly in Indonesian into the base (English)
// columns, so it is copied into the Indonesian slots first: settings "<key>"
// → "<key>@id", content text fields → translations["id"]. Admins can then
// rewrite the base fields in English without losing the Indonesian text.
// Later rows are not touched (missing translations fall back to English).
func bootstrapTranslations(db *gorm.DB) error {
	var marker int64
	if err := db.Model(&models.SiteSetting{}).Where("key = ?", i18nMigratedKey).Count(&marker).Error; err != nil {
		return err
	}
	if marker > 0 {
		return nil
	}
	return db.Transaction(func(tx *gorm.DB) error {
		var settings []models.SiteSetting
		if err := tx.Where("key NOT LIKE ? AND key NOT LIKE ?", "%@%", "\\_%").Find(&settings).Error; err != nil {
			return err
		}
		for _, s := range settings {
			var n int64
			if err := tx.Model(&models.SiteSetting{}).Where("key = ?", s.Key+"@id").Count(&n).Error; err != nil {
				return err
			}
			if n == 0 {
				if err := tx.Create(&models.SiteSetting{Key: s.Key + "@id", Value: s.Value}).Error; err != nil {
					return err
				}
			}
		}

		// id returns the JSON text for {"id": {...non-empty fields}}; written as
		// a plain string so the update does not depend on GORM serializer
		// handling in column updates.
		id := func(fields map[string]string) string {
			kept := map[string]string{}
			for k, v := range fields {
				if strings.TrimSpace(v) != "" {
					kept[k] = v
				}
			}
			raw, _ := json.Marshal(models.Translations{"id": kept})
			return string(raw)
		}
		var topics []models.Topic
		if err := tx.Find(&topics).Error; err != nil {
			return err
		}
		for _, t := range topics {
			if len(t.Translations) == 0 {
				tr := id(map[string]string{"name": t.Name, "description": t.Description, "alt": t.Alt})
				if err := tx.Model(&models.Topic{}).Where("id = ?", t.ID).Update("translations", tr).Error; err != nil {
					return err
				}
			}
		}
		var initiatives []models.Initiative
		if err := tx.Find(&initiatives).Error; err != nil {
			return err
		}
		for _, it := range initiatives {
			if len(it.Translations) == 0 {
				tr := id(map[string]string{"title": it.Title, "tagline": it.Tagline, "alt": it.Alt})
				if err := tx.Model(&models.Initiative{}).Where("id = ?", it.ID).Update("translations", tr).Error; err != nil {
					return err
				}
			}
		}
		var resources []models.Resource
		if err := tx.Find(&resources).Error; err != nil {
			return err
		}
		for _, r := range resources {
			if len(r.Translations) == 0 {
				tr := id(map[string]string{"title": r.Title, "summary": r.Summary})
				if err := tx.Model(&models.Resource{}).Where("id = ?", r.ID).Update("translations", tr).Error; err != nil {
					return err
				}
			}
		}
		var regions []models.Region
		if err := tx.Find(&regions).Error; err != nil {
			return err
		}
		for _, r := range regions {
			if len(r.Translations) == 0 {
				if err := tx.Model(&models.Region{}).Where("id = ?", r.ID).Update("translations", id(map[string]string{"name": r.Name})).Error; err != nil {
					return err
				}
			}
		}
		return tx.Create(&models.SiteSetting{Key: i18nMigratedKey, Value: "true"}).Error
	})
}

func seedDevelopmentUsers(userRepo *repository.UserRepository, roleRepo *repository.RoleRepository) error {
	// Password seed diambil dari env SEED_ADMIN_PASSWORD / SEED_USER_PASSWORD.
	// Fallback "admin123"/"user123" HANYA di luar production — di production
	// password default yang diketahui umum = akun admin terbuka untuk publik.
	isProduction := os.Getenv("APP_ENV") == "production"
	const defaultAdminPass, defaultUserPass = "admin123", "user123"

	users := []struct {
		Name            string
		Email           string
		Password        string
		DefaultPassword string
		RoleName        string
	}{
		{Name: "Admin User", Email: "admin@example.com", Password: os.Getenv("SEED_ADMIN_PASSWORD"), DefaultPassword: defaultAdminPass, RoleName: "admin"},
		{Name: "Demo User", Email: "user@example.com", Password: os.Getenv("SEED_USER_PASSWORD"), DefaultPassword: defaultUserPass, RoleName: "user"},
	}

	// Akun bawaan hanya dibuat pada instalasi baru (belum ada pengguna aktif).
	// Setelah itu akun yang dihapus admin TIDAK dibuat ulang saat restart.
	existingUsers, err := userRepo.FindAll()
	if err != nil {
		return err
	}
	freshInstall := len(existingUsers) == 0

	for _, seed := range users {
		password := seed.Password
		if password == "" {
			if isProduction {
				log.Printf("[warn] %s tidak di-seed: env password seed kosong di production", seed.Email)
				continue
			}
			password = seed.DefaultPassword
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
			if !freshInstall {
				continue
			}
			hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
			if err != nil {
				return err
			}
			// Tombstone soft-delete dengan email yang sama tetap memblokir
			// idx_users_email → INSERT gagal 23505 dan server crash-loop.
			// Purge dulu seperti Register/Create.
			if _, err := userRepo.PurgeDeletedByEmail(seed.Email); err != nil {
				return err
			}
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

		// Existing user: JANGAN timpa password/nama/status yang sudah diatur
		// lewat admin (dulu di-reset tiap restart → ganti password tidak
		// pernah bertahan). Pengecualian:
		//   • hash masih = password default publik dan env berisi password
		//     lain → rotasi sekali ke password env;
		//   • fixture pra-RBAC tanpa role → pasang role seed.
		usesDefault := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(seed.DefaultPassword)) == nil
		rotate := usesDefault && password != seed.DefaultPassword
		if !rotate && len(user.Roles) > 0 {
			continue
		}
		if rotate {
			hashedPassword, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
			if err != nil {
				return err
			}
			user.Password = string(hashedPassword)
			log.Printf("[info] password default %s dirotasi ke password seed dari env", seed.Email)
		}
		if len(user.Roles) > 0 {
			roleIDs = roleIDs[:0]
			for _, r := range user.Roles {
				roleIDs = append(roleIDs, r.ID)
			}
		}
		if err := userRepo.UpdateWithRoles(user, roleIDs); err != nil {
			return err
		}
	}
	return nil
}
