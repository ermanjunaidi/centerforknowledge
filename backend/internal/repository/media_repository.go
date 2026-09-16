package repository

import (
	"errors"

	"gorm.io/gorm"

	"backend/internal/models"
)

// MediaRepository exposes the media blob store.
type MediaRepository struct {
	db *gorm.DB
}

// NewMediaRepository creates a new MediaRepository.
func NewMediaRepository(db *gorm.DB) *MediaRepository {
	return &MediaRepository{db: db}
}

// FindByID returns the media row with the given id, or nil when missing.
// Data (the blob) is deliberately excluded so accidental list/debug use
// stays cheap; Serve uses FindByFilename which needs the bytes.
func (r *MediaRepository) FindByID(id uint) (*models.Media, error) {
	var m models.Media
	err := r.db.Select("id", "filename", "content_type", "size", "created_at", "updated_at").
		First(&m, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &m, nil
}

// FindByFilename returns the full row including blob bytes.
func (r *MediaRepository) FindByFilename(filename string) (*models.Media, error) {
	var m models.Media
	err := r.db.Where("filename = ?", filename).First(&m).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &m, nil
}

// Exists reports whether a filename is already taken (collision suffixing).
func (r *MediaRepository) Exists(filename string) (bool, error) {
	var count int64
	err := r.db.Model(&models.Media{}).Where("filename = ?", filename).Count(&count).Error
	return count > 0, err
}

// Create inserts a media row.
func (r *MediaRepository) Create(m *models.Media) error {
	return r.db.Create(m).Error
}

// Delete removes a media row (hard delete: blobs are not versioned and
// soft-deleted rows would keep occupying unique filenames and bytes).
func (r *MediaRepository) Delete(id uint) error {
	return r.db.Unscoped().Delete(&models.Media{}, id).Error
}
