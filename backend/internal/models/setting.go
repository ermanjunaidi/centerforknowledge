package models

import "time"

// SiteSetting holds page copy & navigation that has no natural table —
// hero text, nav/quick links, section intros, and the footer structure.
// Value is a JSON document (object or array) rendered verbatim into the
// public /api/site bundle, so the frontend can consume any shape without
// schema changes.
type SiteSetting struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Key       string    `gorm:"size:64;uniqueIndex;not null" json:"key"`
	Value     string    `gorm:"type:text;not null" json:"-"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}