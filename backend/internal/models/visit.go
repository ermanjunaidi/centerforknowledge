package models

import "time"

// Visit is a privacy-respecting page-view counter. It stores only a
// timestamp — no IP address, location, or user agent — so the dashboard
// can show total visit counts without collecting personal data about
// visitors.
type Visit struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	CreatedAt time.Time `json:"created_at"`
}
