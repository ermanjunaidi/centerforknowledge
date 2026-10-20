package repository

import (
	"errors"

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

// FindByKey returns the setting row for key, or (nil, nil) when missing.
func (r *SettingRepository) FindByKey(key string) (*models.SiteSetting, error) {
	var setting models.SiteSetting
	err := r.db.Where("key = ?", key).First(&setting).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &setting, nil
}

// UpdateValue stores the JSON document for setting; a new row (ID 0, e.g. a
// first "<key>@<lang>" translation) is inserted.
func (r *SettingRepository) UpdateValue(setting *models.SiteSetting, value string) error {
	setting.Value = value
	return r.db.Save(setting).Error
}
