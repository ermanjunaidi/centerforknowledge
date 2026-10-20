package handlers

import (
	"encoding/json"
	"strings"

	"backend/internal/models"
)

// settingLangSeparator splits a translated setting key: "footer@id" holds the
// Indonesian document for base key "footer" (base = English).
const settingLangSeparator = "@"

// isInternalSettingKey hides bookkeeping rows (e.g. "_i18n_migrated") from
// the public bundle and the admin editor.
func isInternalSettingKey(key string) bool {
	return strings.HasPrefix(key, "_")
}

// requestLang normalises ?lang= to a supported non-default language, or
// models.DefaultLanguage when absent/unknown.
func requestLang(raw string) string {
	lang := strings.ToLower(strings.TrimSpace(raw))
	if models.SupportedLanguages[lang] {
		return lang
	}
	return models.DefaultLanguage
}

// localizeSettings returns base keys only, with "<key>@<lang>" documents
// replacing their base when lang is not the default.
func localizeSettings(rows []models.SiteSetting, lang string) map[string]json.RawMessage {
	out := make(map[string]json.RawMessage, len(rows))
	overrides := map[string]json.RawMessage{}
	for _, s := range rows {
		if isInternalSettingKey(s.Key) {
			continue
		}
		if base, l, ok := strings.Cut(s.Key, settingLangSeparator); ok {
			if l == lang {
				overrides[base] = json.RawMessage(s.Value)
			}
			continue
		}
		out[s.Key] = json.RawMessage(s.Value)
	}
	for k, v := range overrides {
		if base, ok := out[k]; ok {
			out[k] = mergeSettingDocs(base, v)
		}
	}
	return out
}

// mergeSettingDocs overlays a translated document on its English base. For
// JSON objects the merge is per field, so a partial translation keeps the
// English value of every field it does not define; any other shape (array,
// string) is replaced as a whole.
func mergeSettingDocs(base, translated json.RawMessage) json.RawMessage {
	var baseObj, trObj map[string]json.RawMessage
	if json.Unmarshal(base, &baseObj) != nil || json.Unmarshal(translated, &trObj) != nil || baseObj == nil || trObj == nil {
		return translated
	}
	for k, v := range trObj {
		baseObj[k] = v
	}
	merged, err := json.Marshal(baseObj)
	if err != nil {
		return translated
	}
	return merged
}

func overlay(dst *string, t models.Translations, lang, field string) {
	if v := t.Get(lang, field); v != "" {
		*dst = v
	}
}

func localizeTopic(t *models.Topic, lang string) {
	if t == nil {
		return
	}
	overlay(&t.Name, t.Translations, lang, "name")
	overlay(&t.Description, t.Translations, lang, "description")
	overlay(&t.Alt, t.Translations, lang, "alt")
}

// localizeBundle overlays translations in place (no-op for the default language).
func localizeBundle(b *SiteBundle, lang string) {
	if lang == models.DefaultLanguage {
		return
	}
	for i := range b.Topics {
		localizeTopic(&b.Topics[i], lang)
	}
	for i := range b.Initiatives {
		it := &b.Initiatives[i]
		overlay(&it.Title, it.Translations, lang, "title")
		overlay(&it.Tagline, it.Translations, lang, "tagline")
		overlay(&it.Alt, it.Translations, lang, "alt")
		localizeTopic(it.Topic, lang)
	}
	for i := range b.Resources {
		r := &b.Resources[i]
		overlay(&r.Title, r.Translations, lang, "title")
		overlay(&r.Summary, r.Translations, lang, "summary")
		localizeTopic(r.Topic, lang)
	}
	for i := range b.Regions {
		overlay(&b.Regions[i].Name, b.Regions[i].Translations, lang, "name")
	}
}
