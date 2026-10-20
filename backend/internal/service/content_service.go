package service

import (
	"errors"
	"strings"
	"time"

	"backend/internal/models"
	"backend/internal/repository"
)

// ContentService encapsulates admin-side CRUD over the website content
// catalog (topics, initiatives, resources, regions). All ops run with the
// assumption that the caller has already been authorized via the
// RequirePermission middleware.
type ContentService struct {
	contentRepo *repository.ContentRepository
}

// NewContentService wires the dependencies.
func NewContentService(contentRepo *repository.ContentRepository) *ContentService {
	return &ContentService{contentRepo: contentRepo}
}

// trimScholarField normalizes an optional scholar metadata string: blank
// becomes the zero value so the column never stores whitespace-only noise.
func trimScholarField(s string) string {
	return strings.TrimSpace(s)
}

// slugify converts an arbitrary title/name into a URL-safe slug.
func slugify(s string) string {
	s = strings.ToLower(strings.TrimSpace(s))
	var b strings.Builder
	lastDash := false
	for _, r := range s {
		switch {
		case r >= 'a' && r <= 'z', r >= '0' && r <= '9':
			b.WriteRune(r)
			lastDash = false
		default:
			if !lastDash && b.Len() > 0 {
				b.WriteRune('-')
				lastDash = true
			}
		}
	}
	out := strings.Trim(b.String(), "-")
	if out == "" {
		out = "untitled"
	}
	return out
}

// ─── Topics ──────────────────────────────────────────────────────────────

// TopicDisplays is the allowed set for Topic.Display. "tile" renders as an
// image card in the landing topics grid, "link" as an Other Topics row
// entry, "hidden" only as a reference/tag (never rendered on its own).
var TopicDisplays = map[string]bool{
	"tile":   true,
	"link":   true,
	"hidden": true,
}

// CreateTopicInput is the payload accepted by POST /api/content/topics.
type CreateTopicInput struct {
	Name         string              `json:"name"`
	Slug         string              `json:"slug"`
	Description  string              `json:"description"`
	Color        string              `json:"color"`
	Image        string              `json:"image"`
	Alt          string              `json:"alt"`
	Display      string              `json:"display"`
	SortOrder    int                 `json:"sort_order"`
	Translations models.Translations `json:"translations"`
}

// UpdateTopicInput is the payload accepted by PUT /api/content/topics/:id.
type UpdateTopicInput struct {
	Name         *string              `json:"name"`
	Slug         *string              `json:"slug"`
	Description  *string              `json:"description"`
	Color        *string              `json:"color"`
	Image        *string              `json:"image"`
	Alt          *string              `json:"alt"`
	Display      *string              `json:"display"`
	SortOrder    *int                 `json:"sort_order"`
	Translations *models.Translations `json:"translations"`
}

// ListTopics returns every topic ordered for display.
func (s *ContentService) ListTopics() ([]models.Topic, error) {
	return s.contentRepo.ListTopics()
}

// CreateTopic inserts a new topic. Slug defaults to a slugified name when
// omitted; duplicate slugs are rejected with ErrSlugTaken.
func (s *ContentService) CreateTopic(input *CreateTopicInput) (*models.Topic, error) {
	if strings.TrimSpace(input.Name) == "" {
		return nil, errors.New("topic name is required")
	}
	slug := strings.TrimSpace(input.Slug)
	if slug == "" {
		slug = slugify(input.Name)
	}
	if err := s.ensureSlugAvailable("topics", slug, 0); err != nil {
		return nil, err
	}
	display := strings.TrimSpace(input.Display)
	if display == "" {
		display = "tile"
	}
	if !TopicDisplays[display] {
		return nil, errors.New("display must be one of: tile, link, hidden")
	}
	topic := &models.Topic{
		Name:         strings.TrimSpace(input.Name),
		Slug:         slug,
		Description:  input.Description,
		Color:        input.Color,
		Image:        input.Image,
		Alt:          input.Alt,
		Display:      display,
		SortOrder:    input.SortOrder,
		Translations: sanitizeTranslations(input.Translations, models.TopicTranslatableFields),
	}
	if err := s.contentRepo.Create(&topic); err != nil {
		return nil, err
	}
	return topic, nil
}

// UpdateTopic applies partial field changes to a topic.
func (s *ContentService) UpdateTopic(id uint, input *UpdateTopicInput) (*models.Topic, error) {
	topic, err := s.contentRepo.FindTopicByID(id)
	if err != nil {
		return nil, err
	}
	if topic == nil {
		return nil, ErrContentNotFound
	}
	if input.Name != nil {
		if strings.TrimSpace(*input.Name) == "" {
			return nil, errors.New("topic name cannot be empty")
		}
		topic.Name = strings.TrimSpace(*input.Name)
	}
	if input.Slug != nil {
		if err := s.ensureSlugAvailable("topics", *input.Slug, id); err != nil {
			return nil, err
		}
		topic.Slug = strings.TrimSpace(*input.Slug)
	}
	if input.Description != nil {
		topic.Description = *input.Description
	}
	if input.Color != nil {
		topic.Color = *input.Color
	}
	if input.Image != nil {
		topic.Image = *input.Image
	}
	if input.Alt != nil {
		topic.Alt = *input.Alt
	}
	if input.Display != nil {
		display := strings.TrimSpace(*input.Display)
		if !TopicDisplays[display] {
			return nil, errors.New("display must be one of: tile, link, hidden")
		}
		topic.Display = display
	}
	if input.SortOrder != nil {
		topic.SortOrder = *input.SortOrder
	}
	if input.Translations != nil {
		topic.Translations = sanitizeTranslations(*input.Translations, models.TopicTranslatableFields)
	}
	if err := s.contentRepo.Update(&topic); err != nil {
		return nil, err
	}
	return topic, nil
}

// DeleteTopic removes a topic by ID.
func (s *ContentService) DeleteTopic(id uint) error {
	topic, err := s.contentRepo.FindTopicByID(id)
	if err != nil {
		return err
	}
	if topic == nil {
		return ErrContentNotFound
	}
	return s.contentRepo.Delete(&models.Topic{}, id)
}

// ─── Initiatives ─────────────────────────────────────────────────────────

// CreateInitiativeInput is the payload accepted by POST /api/content/initiatives.
type CreateInitiativeInput struct {
	Title        string              `json:"title"`
	Slug         string              `json:"slug"`
	Tagline      string              `json:"tagline"`
	URL          string              `json:"url"`
	Image        string              `json:"image"`
	Alt          string              `json:"alt"`
	TopicID      *uint               `json:"topic_id"`
	Translations models.Translations `json:"translations"`
}

// UpdateInitiativeInput is the payload accepted by PUT /api/content/initiatives/:id.
type UpdateInitiativeInput struct {
	Title        *string              `json:"title"`
	Slug         *string              `json:"slug"`
	Tagline      *string              `json:"tagline"`
	URL          *string              `json:"url"`
	Image        *string              `json:"image"`
	Alt          *string              `json:"alt"`
	TopicID      *uint                `json:"topic_id"`
	Translations *models.Translations `json:"translations"`
}

// ListInitiatives returns every initiative ordered for display.
func (s *ContentService) ListInitiatives() ([]models.Initiative, error) {
	return s.contentRepo.ListInitiatives()
}

// CreateInitiative inserts a new initiative.
func (s *ContentService) CreateInitiative(input *CreateInitiativeInput) (*models.Initiative, error) {
	if strings.TrimSpace(input.Title) == "" {
		return nil, errors.New("initiative title is required")
	}
	slug := strings.TrimSpace(input.Slug)
	if slug == "" {
		slug = slugify(input.Title)
	}
	if err := s.ensureSlugAvailable("initiatives", slug, 0); err != nil {
		return nil, err
	}
	// topic_id == 0 is the "no topic" sentinel (mirrors the update path).
	topicID := input.TopicID
	if topicID != nil && *topicID == 0 {
		topicID = nil
	}
	if topicID != nil {
		if err := s.validateTopic(*topicID); err != nil {
			return nil, err
		}
	}
	initiative := &models.Initiative{
		Title:        strings.TrimSpace(input.Title),
		Slug:         slug,
		Tagline:      input.Tagline,
		URL:          input.URL,
		Image:        input.Image,
		Alt:          input.Alt,
		TopicID:      topicID,
		Translations: sanitizeTranslations(input.Translations, models.InitiativeTranslatableFields),
	}
	if err := s.contentRepo.Create(&initiative); err != nil {
		return nil, err
	}
	return initiative, nil
}

// UpdateInitiative applies partial field changes to an initiative.
func (s *ContentService) UpdateInitiative(id uint, input *UpdateInitiativeInput) (*models.Initiative, error) {
	initiative, err := s.contentRepo.FindInitiativeByID(id)
	if err != nil {
		return nil, err
	}
	if initiative == nil {
		return nil, ErrContentNotFound
	}
	if input.Title != nil {
		if strings.TrimSpace(*input.Title) == "" {
			return nil, errors.New("initiative title cannot be empty")
		}
		initiative.Title = strings.TrimSpace(*input.Title)
	}
	if input.Slug != nil {
		if err := s.ensureSlugAvailable("initiatives", *input.Slug, id); err != nil {
			return nil, err
		}
		initiative.Slug = strings.TrimSpace(*input.Slug)
	}
	if input.Tagline != nil {
		initiative.Tagline = *input.Tagline
	}
	if input.URL != nil {
		initiative.URL = *input.URL
	}
	if input.Image != nil {
		initiative.Image = *input.Image
	}
	if input.Alt != nil {
		initiative.Alt = *input.Alt
	}
	if input.TopicID != nil {
		// topic_id == 0 is the clear sentinel (no topic has id 0).
		if *input.TopicID == 0 {
			initiative.TopicID = nil
		} else {
			if err := s.validateTopic(*input.TopicID); err != nil {
				return nil, err
			}
			initiative.TopicID = input.TopicID
		}
	}
	if input.Translations != nil {
		initiative.Translations = sanitizeTranslations(*input.Translations, models.InitiativeTranslatableFields)
	}
	if err := s.contentRepo.Update(&initiative); err != nil {
		return nil, err
	}
	return initiative, nil
}

// DeleteInitiative removes an initiative by ID.
func (s *ContentService) DeleteInitiative(id uint) error {
	initiative, err := s.contentRepo.FindInitiativeByID(id)
	if err != nil {
		return err
	}
	if initiative == nil {
		return ErrContentNotFound
	}
	return s.contentRepo.Delete(&models.Initiative{}, id)
}

// ─── Resources ───────────────────────────────────────────────────────────

// ResourceTypes is the allowed set for Resource.ResourceType.
var ResourceTypes = map[string]bool{
	"insights":               true,
	"research":               true,
	"technical_perspectives": true,
}

// CreateResourceInput is the payload accepted by POST /api/content/resources.
// Kolom scholar metadata diisi data asli artikel jurnal (research); untuk konten
// non-jurnal boleh kosong.
type CreateResourceInput struct {
	Title         string              `json:"title"`
	Slug          string              `json:"slug"`
	ResourceType  string              `json:"resource_type"`
	Summary       string              `json:"summary"`
	Featured      bool                `json:"featured"`
	PublishedDate *time.Time          `json:"published_date"`
	Authors       string              `json:"authors"`
	Journal       string              `json:"journal"`
	DOI           string              `json:"doi"`
	SourceURL     string              `json:"source_url"`
	Citations     int                 `json:"citations"`
	VersionsCount int                 `json:"versions_count"`
	TopicID       *uint               `json:"topic_id"`
	Translations  models.Translations `json:"translations"`
}

// UpdateResourceInput is the payload accepted by PUT /api/content/resources/:id.
type UpdateResourceInput struct {
	Title              *string              `json:"title"`
	Slug               *string              `json:"slug"`
	ResourceType       *string              `json:"resource_type"`
	Summary            *string              `json:"summary"`
	Featured           *bool                `json:"featured"`
	PublishedDate      *time.Time           `json:"published_date"`
	ClearPublishedDate bool                 `json:"clear_published_date"`
	Authors            *string              `json:"authors"`
	Journal            *string              `json:"journal"`
	DOI                *string              `json:"doi"`
	SourceURL          *string              `json:"source_url"`
	Citations          *int                 `json:"citations"`
	VersionsCount      *int                 `json:"versions_count"`
	TopicID            *uint                `json:"topic_id"`
	Translations       *models.Translations `json:"translations"`
}

// ListResources returns every resource with its topic preloaded.
func (s *ContentService) ListResources() ([]models.Resource, error) {
	return s.contentRepo.ListResources()
}

// CreateResource inserts a new resource.
func (s *ContentService) CreateResource(input *CreateResourceInput) (*models.Resource, error) {
	if strings.TrimSpace(input.Title) == "" {
		return nil, errors.New("resource title is required")
	}
	if !ResourceTypes[input.ResourceType] {
		return nil, errors.New("resource_type must be one of: insights, research, technical_perspectives")
	}
	slug := strings.TrimSpace(input.Slug)
	if slug == "" {
		slug = slugify(input.Title)
	}
	if err := s.ensureSlugAvailable("resources", slug, 0); err != nil {
		return nil, err
	}
	// topic_id == 0 is the "no topic" sentinel (mirrors the update path).
	topicID := input.TopicID
	if topicID != nil && *topicID == 0 {
		topicID = nil
	}
	if topicID != nil {
		if err := s.validateTopic(*topicID); err != nil {
			return nil, err
		}
	}
	resource := &models.Resource{
		Title:         strings.TrimSpace(input.Title),
		Slug:          slug,
		ResourceType:  input.ResourceType,
		Summary:       input.Summary,
		Featured:      input.Featured,
		PublishedDate: input.PublishedDate,
		Authors:       trimScholarField(input.Authors),
		Journal:       trimScholarField(input.Journal),
		DOI:           trimScholarField(input.DOI),
		SourceURL:     trimScholarField(input.SourceURL),
		Citations:     input.Citations,
		VersionsCount: input.VersionsCount,
		TopicID:       topicID,
		Translations:  sanitizeTranslations(input.Translations, models.ResourceTranslatableFields),
	}
	if err := s.contentRepo.Create(&resource); err != nil {
		return nil, err
	}
	return s.contentRepo.FindResourceByID(resource.ID)
}

// UpdateResource applies partial field changes to a resource.
func (s *ContentService) UpdateResource(id uint, input *UpdateResourceInput) (*models.Resource, error) {
	resource, err := s.contentRepo.FindResourceByID(id)
	if err != nil {
		return nil, err
	}
	if resource == nil {
		return nil, ErrContentNotFound
	}
	if input.Title != nil {
		if strings.TrimSpace(*input.Title) == "" {
			return nil, errors.New("resource title cannot be empty")
		}
		resource.Title = strings.TrimSpace(*input.Title)
	}
	if input.Slug != nil {
		if err := s.ensureSlugAvailable("resources", *input.Slug, id); err != nil {
			return nil, err
		}
		resource.Slug = strings.TrimSpace(*input.Slug)
	}
	if input.ResourceType != nil {
		if !ResourceTypes[*input.ResourceType] {
			return nil, errors.New("resource_type must be one of: insights, research, technical_perspectives")
		}
		resource.ResourceType = *input.ResourceType
	}
	if input.Summary != nil {
		resource.Summary = *input.Summary
	}
	if input.Featured != nil {
		resource.Featured = *input.Featured
	}
	if input.ClearPublishedDate {
		resource.PublishedDate = nil
	} else if input.PublishedDate != nil {
		resource.PublishedDate = input.PublishedDate
	}
	if input.Authors != nil {
		resource.Authors = trimScholarField(*input.Authors)
	}
	if input.Journal != nil {
		resource.Journal = trimScholarField(*input.Journal)
	}
	if input.DOI != nil {
		resource.DOI = trimScholarField(*input.DOI)
	}
	if input.SourceURL != nil {
		resource.SourceURL = trimScholarField(*input.SourceURL)
	}
	if input.Citations != nil {
		resource.Citations = *input.Citations
	}
	if input.VersionsCount != nil {
		resource.VersionsCount = *input.VersionsCount
	}
	if input.TopicID != nil {
		// topic_id == 0 is the clear sentinel (no topic has id 0).
		if *input.TopicID == 0 {
			resource.TopicID = nil
		} else {
			if err := s.validateTopic(*input.TopicID); err != nil {
				return nil, err
			}
			resource.TopicID = input.TopicID
		}
	}
	if input.Translations != nil {
		resource.Translations = sanitizeTranslations(*input.Translations, models.ResourceTranslatableFields)
	}
	if err := s.contentRepo.Update(&resource); err != nil {
		return nil, err
	}
	return s.contentRepo.FindResourceByID(resource.ID)
}

// DeleteResource soft-deletes a resource by ID (Resource has DeletedAt).
func (s *ContentService) DeleteResource(id uint) error {
	resource, err := s.contentRepo.FindResourceByID(id)
	if err != nil {
		return err
	}
	if resource == nil {
		return ErrContentNotFound
	}
	return s.contentRepo.Delete(&models.Resource{}, id)
}

// ─── Regions ─────────────────────────────────────────────────────────────

// CreateRegionInput is the payload accepted by POST /api/content/regions.
type CreateRegionInput struct {
	Name         string              `json:"name"`
	Slug         string              `json:"slug"`
	Translations models.Translations `json:"translations"`
}

// UpdateRegionInput is the payload accepted by PUT /api/content/regions/:id.
type UpdateRegionInput struct {
	Name         *string              `json:"name"`
	Slug         *string              `json:"slug"`
	Translations *models.Translations `json:"translations"`
}

// ListRegions returns every region ordered for display.
func (s *ContentService) ListRegions() ([]models.Region, error) {
	return s.contentRepo.ListRegions()
}

// CreateRegion inserts a new region.
func (s *ContentService) CreateRegion(input *CreateRegionInput) (*models.Region, error) {
	if strings.TrimSpace(input.Name) == "" {
		return nil, errors.New("region name is required")
	}
	slug := strings.TrimSpace(input.Slug)
	if slug == "" {
		slug = slugify(input.Name)
	}
	if err := s.ensureSlugAvailable("regions", slug, 0); err != nil {
		return nil, err
	}
	region := &models.Region{
		Name:         strings.TrimSpace(input.Name),
		Slug:         slug,
		Translations: sanitizeTranslations(input.Translations, models.RegionTranslatableFields),
	}
	if err := s.contentRepo.Create(&region); err != nil {
		return nil, err
	}
	return region, nil
}

// UpdateRegion applies partial field changes to a region.
func (s *ContentService) UpdateRegion(id uint, input *UpdateRegionInput) (*models.Region, error) {
	region, err := s.contentRepo.FindRegionByID(id)
	if err != nil {
		return nil, err
	}
	if region == nil {
		return nil, ErrContentNotFound
	}
	if input.Name != nil {
		if strings.TrimSpace(*input.Name) == "" {
			return nil, errors.New("region name cannot be empty")
		}
		region.Name = strings.TrimSpace(*input.Name)
	}
	if input.Slug != nil {
		if err := s.ensureSlugAvailable("regions", *input.Slug, id); err != nil {
			return nil, err
		}
		region.Slug = strings.TrimSpace(*input.Slug)
	}
	if input.Translations != nil {
		region.Translations = sanitizeTranslations(*input.Translations, models.RegionTranslatableFields)
	}
	if err := s.contentRepo.Update(&region); err != nil {
		return nil, err
	}
	return region, nil
}

// DeleteRegion removes a region by ID.
func (s *ContentService) DeleteRegion(id uint) error {
	region, err := s.contentRepo.FindRegionByID(id)
	if err != nil {
		return err
	}
	if region == nil {
		return ErrContentNotFound
	}
	return s.contentRepo.Delete(&models.Region{}, id)
}

// ─── Shared helpers ──────────────────────────────────────────────────────

// ensureSlugAvailable rejects a slug already used by ANOTHER row of the
// given table. `excludeID` skips the current row during updates.
func (s *ContentService) ensureSlugAvailable(table, slug string, excludeID uint) error {
	slug = strings.TrimSpace(slug)
	if slug == "" {
		return errors.New("slug cannot be empty")
	}
	var count int64
	q := s.contentRepo.Table(table).Where("slug = ?", slug)
	if excludeID != 0 {
		q = q.Where("id <> ?", excludeID)
	}
	if err := q.Count(&count).Error; err != nil {
		return err
	}
	if count > 0 {
		return ErrSlugTaken
	}
	return nil
}

// validateTopic ensures a topic_id reference points at an existing topic.
func (s *ContentService) validateTopic(id uint) error {
	topic, err := s.contentRepo.FindTopicByID(id)
	if err != nil {
		return err
	}
	if topic == nil {
		return ErrTopicNotFound
	}
	return nil
}

// Domain errors surfaced to the handler layer.
var (
	ErrContentNotFound = errors.New("content not found")
	ErrSlugTaken       = errors.New("slug already in use")
	ErrTopicNotFound   = errors.New("topic not found")
)

// sanitizeTranslations keeps only supported languages and the entity's
// translatable fields, dropping blank values (blank = fall back to English).
func sanitizeTranslations(in models.Translations, fields []string) models.Translations {
	out := models.Translations{}
	for lang, values := range in {
		if !models.SupportedLanguages[lang] {
			continue
		}
		kept := map[string]string{}
		for _, f := range fields {
			if v := values[f]; strings.TrimSpace(v) != "" {
				kept[f] = v
			}
		}
		if len(kept) > 0 {
			out[lang] = kept
		}
	}
	return out
}
