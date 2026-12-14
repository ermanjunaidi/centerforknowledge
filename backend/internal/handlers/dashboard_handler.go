package handlers

import (
	"time"

	"github.com/gofiber/fiber/v2"

	"backend/internal/models"
	"backend/internal/repository"
)

// DashboardHandler aggregates platform-wide data for the admin dashboard.
// It reads live counts from every table (users, roles, permissions,
// topics, initiatives, resources, regions) plus a recent-activity feed so
// the frontend never renders hardcoded numbers.
type DashboardHandler struct {
	userRepo       *repository.UserRepository
	roleRepo       *repository.RoleRepository
	permissionRepo *repository.PermissionRepository
	contentRepo    *repository.ContentRepository
	visitRepo      *repository.VisitRepository
}

// NewDashboardHandler wires the dependencies.
func NewDashboardHandler(
	userRepo *repository.UserRepository,
	roleRepo *repository.RoleRepository,
	permissionRepo *repository.PermissionRepository,
	contentRepo *repository.ContentRepository,
	visitRepo *repository.VisitRepository,
) *DashboardHandler {
	return &DashboardHandler{
		userRepo:       userRepo,
		roleRepo:       roleRepo,
		permissionRepo: permissionRepo,
		contentRepo:    contentRepo,
		visitRepo:      visitRepo,
	}
}

// ActivityItem is one entry in the dashboard's recent-activity feed.
type ActivityItem struct {
	Kind      string    `json:"kind"`
	Title     string    `json:"title"`
	Subtitle  string    `json:"subtitle"`
	CreatedAt time.Time `json:"created_at"`
}

// DashboardSummary is the payload of GET /api/dashboard/summary.
type DashboardSummary struct {
	Users            map[string]int64 `json:"users"`
	Roles            map[string]int64 `json:"roles"`
	Permissions      map[string]int64 `json:"permissions"`
	Topics           map[string]int64 `json:"topics"`
	Initiatives      map[string]int64 `json:"initiatives"`
	Resources        map[string]any  `json:"resources"`
	Regions          map[string]int64 `json:"regions"`
	Visits           map[string]int64 `json:"visits"`
	RecentUsers      []models.User    `json:"recent_users"`
	RecentResources  []models.Resource `json:"recent_resources"`
	RecentActivity   []ActivityItem   `json:"recent_activity"`
	GeneratedAt      time.Time        `json:"generated_at"`
}

// Summary handles GET /api/dashboard/summary.
func (h *DashboardHandler) Summary(c *fiber.Ctx) error {
	totalUsers, err := h.userRepo.CountAll()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	activeUsers, err := h.userRepo.CountActive()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	totalRoles, err := h.roleRepo.CountAll()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	totalPerms, err := h.permissionRepo.CountAll()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	totalTopics, err := h.contentRepo.CountTopics()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	totalInitiatives, err := h.contentRepo.CountInitiatives()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	totalResources, err := h.contentRepo.CountResources()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	featuredResources, err := h.contentRepo.CountFeaturedResources()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	byType, err := h.contentRepo.CountResourcesByType()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	totalRegions, err := h.contentRepo.CountRegions()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	totalVisits, err := h.visitRepo.CountAll()
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	visitsToday, err := h.visitRepo.CountSince(time.Now().Add(-24 * time.Hour))
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	recentUsers, err := h.userRepo.RecentUsers(5)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}
	// The dashboard is reachable by any dashboard:read holder (including the
	// default `user` role), so scrub PII (email) from the exposed feed.
	for i := range recentUsers {
		recentUsers[i].Email = ""
	}
	recentResources, err := h.contentRepo.RecentResources(5)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"error": err.Error()})
	}

	summary := &DashboardSummary{
		Users:       map[string]int64{"total": totalUsers, "active": activeUsers, "inactive": totalUsers - activeUsers},
		Roles:       map[string]int64{"total": totalRoles},
		Permissions: map[string]int64{"total": totalPerms},
		Topics:      map[string]int64{"total": totalTopics},
		Initiatives: map[string]int64{"total": totalInitiatives},
		Resources: map[string]any{
			"total":    totalResources,
			"featured": featuredResources,
			"by_type":  byType,
		},
		Regions:         map[string]int64{"total": totalRegions},
		Visits:          map[string]int64{"total": totalVisits, "today": visitsToday},
		RecentUsers:     recentUsers,
		RecentResources: recentResources,
		RecentActivity:  buildActivityFeed(recentUsers, recentResources),
		GeneratedAt:     time.Now(),
	}
	return c.JSON(fiber.Map{"summary": summary})
}

// buildActivityFeed merges recent users + resources into a single,
// chronologically-ordered feed the dashboard renders as "Recent Activity".
func buildActivityFeed(users []models.User, resources []models.Resource) []ActivityItem {
	items := make([]ActivityItem, 0, len(users)+len(resources))
	for _, u := range users {
		items = append(items, ActivityItem{
			Kind:      "user",
			Title:     u.Name,
			Subtitle:  "registered an account",
			CreatedAt: u.CreatedAt,
		})
	}
	for _, r := range resources {
		items = append(items, ActivityItem{
			Kind:      "resource",
			Title:     r.Title,
			Subtitle:  "published a " + r.ResourceType + " resource",
			CreatedAt: r.CreatedAt,
		})
	}
	// newest first
	for i := 1; i < len(items); i++ {
		for j := i; j > 0 && items[j-1].CreatedAt.Before(items[j].CreatedAt); j-- {
			items[j-1], items[j] = items[j], items[j-1]
		}
	}
	return items
}
