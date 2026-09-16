package models

import "time"

// Media stores uploaded images as raw bytes in Postgres (bytea) instead of
// on disk, so content rows referencing /api/media/<filename> resolve to a
// database-served blob and environments never drift on static assets.
// Data is excluded from JSON — never serialize megabytes of image bytes
// through list endpoints.
type Media struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	Filename    string    `gorm:"size:255;uniqueIndex;not null" json:"filename"`
	ContentType string    `gorm:"size:100;not null" json:"content_type"`
	Size        int64     `gorm:"not null" json:"size"`
	Data        []byte    `gorm:"type:bytea;not null" json:"-"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// TableName pins the table name: GORM's inflector would otherwise pluralize
// "Media" unpredictably across versions, breaking migration parity.
func (Media) TableName() string { return "media" }
