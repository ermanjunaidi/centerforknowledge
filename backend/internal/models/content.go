package models

import (
	"time"

	"gorm.io/gorm"
)

// Content models untuk template website ala wri.org.
// Struktur meniru organisasi konten WRI: topik, inisiatif, region,
// dan resource (insights / research / technical perspectives).

// Topic mewakili satu area fokus (Climate, Kesehatan Publik, dst).
// Display menentukan cara tampil di landing: "tile" (kartu gambar),
// "link" (baris Other Topics), atau "hidden" (hanya untuk referensi
// tag resource/initiative, tidak dirender di grid topik).
type Topic struct {
	ID          uint      `gorm:"primaryKey" json:"id"`
	Name        string    `gorm:"size:100;uniqueIndex;not null" json:"name"`
	Slug        string    `gorm:"size:150;uniqueIndex;not null" json:"slug"`
	Description string    `gorm:"size:1000" json:"description"`
	Color       string    `gorm:"size:20" json:"color"`
	Image       string    `gorm:"size:255" json:"image"`
	Alt         string    `gorm:"size:255" json:"alt"`
	Display     string    `gorm:"size:20;default:'tile'" json:"display"`
	SortOrder   int       `gorm:"default:0" json:"sort_order"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// Initiative mewakili satu program/koalisi CKI (RAGA, Pantau Bareng JIIPE, dst).
type Initiative struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Title     string    `gorm:"size:255;not null" json:"title"`
	Slug      string    `gorm:"size:255;uniqueIndex;not null" json:"slug"`
	Tagline   string    `gorm:"size:4000" json:"tagline"`
	URL       string    `gorm:"size:255" json:"url"`
	Image     string    `gorm:"size:255" json:"image"`
	Alt       string    `gorm:"size:255" json:"alt"`
	TopicID   *uint     `json:"topic_id"`
	Topic     *Topic    `gorm:"foreignKey:TopicID" json:"topic,omitempty"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// Resource mewakili satu artikel/konten (Insights, Research, Technical Perspectives).
type Resource struct {
	ID            uint      `gorm:"primaryKey" json:"id"`
	Title         string    `gorm:"size:255;not null" json:"title"`
	Slug          string    `gorm:"size:255;uniqueIndex;not null" json:"slug"`
	ResourceType  string    `gorm:"size:50;not null" json:"resource_type"` // insights | research | technical_perspectives
	Summary       string    `gorm:"size:2000" json:"summary"`
	Featured      bool      `gorm:"default:false" json:"featured"`
	PublishedDate *time.Time `json:"published_date"`
	TopicID       *uint     `json:"topic_id"`
	Topic         *Topic    `gorm:"foreignKey:TopicID" json:"topic,omitempty"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
	DeletedAt     gorm.DeletedAt `gorm:"index" json:"-"`
}

// Region mewakili kantor/regional WRI di seluruh dunia.
type Region struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Name      string    `gorm:"size:100;uniqueIndex;not null" json:"name"`
	Slug      string    `gorm:"size:150;uniqueIndex;not null" json:"slug"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}
