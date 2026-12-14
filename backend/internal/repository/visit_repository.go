package repository

import (
	"time"

	"gorm.io/gorm"

	"backend/internal/models"
)

type VisitRepository struct {
	db *gorm.DB
}

func NewVisitRepository(db *gorm.DB) *VisitRepository {
	return &VisitRepository{db: db}
}

func (r *VisitRepository) Create(v *models.Visit) error {
	return r.db.Create(v).Error
}

func (r *VisitRepository) CountAll() (int64, error) {
	var n int64
	err := r.db.Model(&models.Visit{}).Count(&n).Error
	return n, err
}

func (r *VisitRepository) CountSince(since time.Time) (int64, error) {
	var n int64
	err := r.db.Model(&models.Visit{}).Where("created_at >= ?", since).Count(&n).Error
	return n, err
}

func (r *VisitRepository) Recent(limit int) ([]models.Visit, error) {
	var rows []models.Visit
	err := r.db.Order("created_at DESC").Limit(limit).Find(&rows).Error
	return rows, err
}
