package models

import "time"

// NewsletterSubscriber is one email address from the landing-page
// "Stay Informed" form. Email is stored lower-cased and unique, so signing
// up twice is a no-op.
type NewsletterSubscriber struct {
	ID        uint      `gorm:"primaryKey" json:"id"`
	Email     string    `gorm:"size:254;uniqueIndex;not null" json:"email"`
	Lang      string    `gorm:"size:8" json:"lang"`
	CreatedAt time.Time `json:"created_at"`
}
