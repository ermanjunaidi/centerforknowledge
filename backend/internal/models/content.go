package models

import (
	"time"

	"gorm.io/gorm"
)

// Content models untuk website CKI: topik, inisiatif, region,
// dan resource (insights / research / technical perspectives).

// Topic mewakili satu area fokus (Climate, Kesehatan Publik, dst).
// Display menentukan cara tampil di landing: "tile" (kartu gambar),
// "link" (baris Other Topics), atau "hidden" (hanya untuk referensi
// tag resource/initiative, tidak dirender di grid topik).
type Topic struct {
	ID           uint         `gorm:"primaryKey" json:"id"`
	Name         string       `gorm:"size:100;uniqueIndex;not null" json:"name"`
	Slug         string       `gorm:"size:150;uniqueIndex;not null" json:"slug"`
	Description  string       `gorm:"size:1000" json:"description"`
	Color        string       `gorm:"size:20" json:"color"`
	Image        string       `gorm:"size:255" json:"image"`
	Alt          string       `gorm:"size:255" json:"alt"`
	Display      string       `gorm:"size:20;default:'tile'" json:"display"`
	SortOrder    int          `gorm:"default:0" json:"sort_order"`
	Translations Translations `gorm:"serializer:json;type:text" json:"translations"`
	CreatedAt    time.Time    `json:"created_at"`
	UpdatedAt    time.Time    `json:"updated_at"`
}

// Initiative mewakili satu program/koalisi CKI (RAGA, Pantau Bareng JIIPE, dst).
type Initiative struct {
	ID           uint         `gorm:"primaryKey" json:"id"`
	Title        string       `gorm:"size:255;not null" json:"title"`
	Slug         string       `gorm:"size:255;uniqueIndex;not null" json:"slug"`
	Tagline      string       `gorm:"size:4000" json:"tagline"`
	URL          string       `gorm:"size:255" json:"url"`
	Image        string       `gorm:"size:255" json:"image"`
	Alt          string       `gorm:"size:255" json:"alt"`
	TopicID      *uint        `json:"topic_id"`
	Topic        *Topic       `gorm:"foreignKey:TopicID" json:"topic,omitempty"`
	Translations Translations `gorm:"serializer:json;type:text" json:"translations"`
	CreatedAt    time.Time    `json:"created_at"`
	UpdatedAt    time.Time    `json:"updated_at"`
}

// Resource mewakili satu artikel/konten (Insights, Research, Technical Perspectives).
// Untuk resource_type "research" kolom scholar metadata (authors .. versions_count)
// dipakai untuk menampilkan metadata Google Scholar di halaman publik /research
// dan halaman detail /research/:slug — semua diisi data asli lewat Admin Dashboard.
type Resource struct {
	ID            uint       `gorm:"primaryKey" json:"id"`
	Title         string     `gorm:"size:255;not null" json:"title"`
	Slug          string     `gorm:"size:255;uniqueIndex;not null" json:"slug"`
	ResourceType  string     `gorm:"size:50;not null" json:"resource_type"` // insights | research | technical_perspectives
	Summary       string     `gorm:"size:2000" json:"summary"`
	Featured      bool       `gorm:"default:false" json:"featured"`
	PublishedDate *time.Time `json:"published_date"`
	// Scholar metadata (research articles; kosong untuk konten non-jurnal).
	Authors       string         `gorm:"size:500" json:"authors"`
	Journal       string         `gorm:"size:255" json:"journal"`
	DOI           string         `gorm:"size:100" json:"doi"`
	SourceURL     string         `gorm:"size:500" json:"source_url"`
	Citations     int            `gorm:"default:0" json:"citations"`
	VersionsCount int            `gorm:"default:0" json:"versions_count"`
	TopicID       *uint          `json:"topic_id"`
	Topic         *Topic         `gorm:"foreignKey:TopicID" json:"topic,omitempty"`
	Translations  Translations   `gorm:"serializer:json;type:text" json:"translations"`
	CreatedAt     time.Time      `json:"created_at"`
	UpdatedAt     time.Time      `json:"updated_at"`
	DeletedAt     gorm.DeletedAt `gorm:"index" json:"-"`
}

// Region mewakili wilayah kerja CKI.
type Region struct {
	ID           uint         `gorm:"primaryKey" json:"id"`
	Name         string       `gorm:"size:100;uniqueIndex;not null" json:"name"`
	Slug         string       `gorm:"size:150;uniqueIndex;not null" json:"slug"`
	Translations Translations `gorm:"serializer:json;type:text" json:"translations"`
	CreatedAt    time.Time    `json:"created_at"`
	UpdatedAt    time.Time    `json:"updated_at"`
}
