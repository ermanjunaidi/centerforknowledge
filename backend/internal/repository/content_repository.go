package repository

import (
	"errors"

	"gorm.io/gorm"
	"gorm.io/gorm/clause"

	"backend/internal/models"
)

// ContentRepository handles database operations for the website content
// catalog (topics, initiatives, resources, regions). These entities are
// auto-migrated and seeded in main.go; this repository exposes the CRUD
// surface the admin content pages and the dashboard summary rely on.
type ContentRepository struct {
	db *gorm.DB
}

// NewContentRepository creates a new ContentRepository.
func NewContentRepository(db *gorm.DB) *ContentRepository {
	return &ContentRepository{db: db}
}

// Table exposes the underlying gorm.DB scoped to a table name so the
// service layer can run lightweight queries (e.g. slug uniqueness checks).
func (r *ContentRepository) Table(name string) *gorm.DB {
	return r.db.Table(name)
}

// Create inserts any content entity.
func (r *ContentRepository) Create(dest any) error {
	return r.db.Create(dest).Error
}

// Update saves field changes on any content entity. The caller must
// mutate the entity's fields before calling. Associations are omitted so a
// preloaded belongs-to (e.g. Resource.Topic) is never re-saved or
// re-associated — otherwise a nil TopicID would be silently overwritten
// back to the old topic on save.
func (r *ContentRepository) Update(dest any) error {
	return r.db.Omit(clause.Associations).Save(dest).Error
}

// Delete removes a row by primary key. Entities with gorm.DeletedAt
// (Resource) are soft-deleted; the others are hard-deleted.
func (r *ContentRepository) Delete(model any, id uint) error {
	return r.db.Delete(model, id).Error
}

// ─── Topics ─────────────────────────────────────────────────────────────

// ListTopics returns every topic ordered by sort_order then name.
func (r *ContentRepository) ListTopics() ([]models.Topic, error) {
	var topics []models.Topic
	err := r.db.Order("sort_order ASC, name ASC").Find(&topics).Error
	return topics, err
}

// FindTopicByID looks up a topic by primary key.
func (r *ContentRepository) FindTopicByID(id uint) (*models.Topic, error) {
	var topic models.Topic
	err := r.db.First(&topic, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &topic, nil
}

// FindTopicBySlug looks up a topic by its unique slug.
func (r *ContentRepository) FindTopicBySlug(slug string) (*models.Topic, error) {
	var topic models.Topic
	err := r.db.Where("slug = ?", slug).First(&topic).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &topic, nil
}

// CountTopics returns the total number of topics.
func (r *ContentRepository) CountTopics() (int64, error) {
	var count int64
	err := r.db.Model(&models.Topic{}).Count(&count).Error
	return count, err
}

// ─── Initiatives ─────────────────────────────────────────────────────────

// ListInitiatives returns every initiative ordered by title.
func (r *ContentRepository) ListInitiatives() ([]models.Initiative, error) {
	var initiatives []models.Initiative
	err := r.db.Preload("Topic").Order("id ASC").Find(&initiatives).Error
	return initiatives, err
}

// FindInitiativeByID looks up an initiative by primary key.
func (r *ContentRepository) FindInitiativeByID(id uint) (*models.Initiative, error) {
	var initiative models.Initiative
	err := r.db.First(&initiative, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &initiative, nil
}

// FindInitiativeBySlug looks up an initiative by its unique slug.
func (r *ContentRepository) FindInitiativeBySlug(slug string) (*models.Initiative, error) {
	var initiative models.Initiative
	err := r.db.Where("slug = ?", slug).First(&initiative).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &initiative, nil
}

// CountInitiatives returns the total number of initiatives.
func (r *ContentRepository) CountInitiatives() (int64, error) {
	var count int64
	err := r.db.Model(&models.Initiative{}).Count(&count).Error
	return count, err
}

// ─── Resources ───────────────────────────────────────────────────────────

// ListResources returns every non-deleted resource with its topic preloaded,
// ordered by published_date DESC (nulls last), then id DESC.
func (r *ContentRepository) ListResources() ([]models.Resource, error) {
	var resources []models.Resource
	err := r.db.Preload("Topic").
		Order("published_date DESC NULLS LAST, id DESC").
		Find(&resources).Error
	return resources, err
}

// FindResourceByID looks up a resource by primary key, preloading its topic.
func (r *ContentRepository) FindResourceByID(id uint) (*models.Resource, error) {
	var resource models.Resource
	err := r.db.Preload("Topic").First(&resource, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &resource, nil
}

// FindResourceBySlug looks up a resource by its unique slug.
func (r *ContentRepository) FindResourceBySlug(slug string) (*models.Resource, error) {
	var resource models.Resource
	err := r.db.Preload("Topic").Where("slug = ?", slug).First(&resource).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &resource, nil
}

// CountResources returns the total number of non-deleted resources.
func (r *ContentRepository) CountResources() (int64, error) {
	var count int64
	err := r.db.Model(&models.Resource{}).Count(&count).Error
	return count, err
}

// CountFeaturedResources returns the number of featured resources.
func (r *ContentRepository) CountFeaturedResources() (int64, error) {
	var count int64
	err := r.db.Model(&models.Resource{}).Where("featured = ?", true).Count(&count).Error
	return count, err
}

// RecentResources returns the newest `limit` resources with their topic
// loaded (used for the dashboard activity feed).
func (r *ContentRepository) RecentResources(limit int) ([]models.Resource, error) {
	var resources []models.Resource
	err := r.db.Preload("Topic").
		Order("id DESC").
		Limit(limit).
		Find(&resources).Error
	return resources, err
}

// CountResourcesByType returns the number of non-deleted resources per
// resource_type (insights | research | technical_perspectives).
func (r *ContentRepository) CountResourcesByType() (map[string]int64, error) {
	type row struct {
		ResourceType string
		Count        int64
	}
	var rows []row
	if err := r.db.Model(&models.Resource{}).
		Select("resource_type, COUNT(*) AS count").
		Group("resource_type").Scan(&rows).Error; err != nil {
		return nil, err
	}
	out := map[string]int64{}
	for _, rw := range rows {
		out[rw.ResourceType] = rw.Count
	}
	return out, nil
}

// ─── Regions ─────────────────────────────────────────────────────────────

// ListRegions returns every region ordered by name.
func (r *ContentRepository) ListRegions() ([]models.Region, error) {
	var regions []models.Region
	err := r.db.Order("name ASC").Find(&regions).Error
	return regions, err
}

// FindRegionByID looks up a region by primary key.
func (r *ContentRepository) FindRegionByID(id uint) (*models.Region, error) {
	var region models.Region
	err := r.db.First(&region, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &region, nil
}

// FindRegionBySlug looks up a region by its unique slug.
func (r *ContentRepository) FindRegionBySlug(slug string) (*models.Region, error) {
	var region models.Region
	err := r.db.Where("slug = ?", slug).First(&region).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &region, nil
}

// CountRegions returns the total number of regions.
func (r *ContentRepository) CountRegions() (int64, error) {
	var count int64
	err := r.db.Model(&models.Region{}).Count(&count).Error
	return count, err
}
