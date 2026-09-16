package repository

import (
	"gorm.io/gorm"

	"backend/internal/models"
)

// SettingRepository exposes the site settings key/value store.
type SettingRepository struct {
	db *gorm.DB
}

// NewSettingRepository creates a new SettingRepository.
func NewSettingRepository(db *gorm.DB) *SettingRepository {
	return &SettingRepository{db: db}
}

// ListAll returns every setting row ordered by key.
func (r *SettingRepository) ListAll() ([]models.SiteSetting, error) {
	var settings []models.SiteSetting
	err := r.db.Order("key ASC").Find(&settings).Error
	return settings, err
}