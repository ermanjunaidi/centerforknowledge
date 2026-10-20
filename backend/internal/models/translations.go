package models

// Translations holds per-language overrides of translatable text fields,
// e.g. {"id": {"title": "...", "tagline": "..."}}. Base columns hold the
// default language (English); GET /api/site?lang=id overlays the non-empty
// values. Stored as a JSON text column via GORM's json serializer.
type Translations map[string]map[string]string

// DefaultLanguage is the language of the base columns / setting keys.
const DefaultLanguage = "en"

// SupportedLanguages lists the non-default languages that may carry
// translations (setting keys use the "<key>@<lang>" suffix).
var SupportedLanguages = map[string]bool{"id": true}

// Translatable text fields per content entity (JSON field names).
var (
	TopicTranslatableFields      = []string{"name", "description", "alt"}
	InitiativeTranslatableFields = []string{"title", "tagline", "alt"}
	ResourceTranslatableFields   = []string{"title", "summary"}
	RegionTranslatableFields     = []string{"name"}
)

// Get returns the translated value for lang/field, or "" when absent.
func (t Translations) Get(lang, field string) string {
	if t == nil {
		return ""
	}
	return t[lang][field]
}
