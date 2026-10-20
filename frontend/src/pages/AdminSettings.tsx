// AdminSettings edits the site_settings key/value store that drives the
// landing page copy, navigation and footer. Each setting is a free-form JSON
// document, so the form is generated from the value's shape: strings become
// inputs/textareas, arrays become add/remove/reorder lists, objects become
// grouped fields. Every section saves independently (PUT /api/settings/:key).
// Layout mirrors AdminContent: segmented tab navbar, active tab in ?tab=
// (client-side only — no reload; back/refresh keep the tab).
// Input language: English edits the base key, Indonesian edits "<key>@id"
// (created on first save; GET /api/site?lang=id prefers it over the base).

import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "react-router"
import { ArrowDown, ArrowUp, Check, Loader2, Plus, Trash2 } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import ImageField from "@/components/ImageField"
import { ApiError, settingsApi } from "@/lib/api"
import { useAuth } from "@/context/auth-context"
import { type Lang, useI18n } from "@/i18n/i18n-context"
import InputLanguageTabs from "@/components/InputLanguageTabs"

type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

type SettingsTab = "hero" | "header" | "home" | "footer" | "other"

const TABS: { key: SettingsTab; label: string; description: string }[] = [
  { key: "hero", label: "Identity & Hero", description: "Site name, hero text at the top of the landing page, and copyright." },
  { key: "header", label: "Header", description: "Header menus, Donate button, ☰ menu, and topic filter." },
  { key: "home", label: "Home", description: "Intro paragraph of each section and the Work Regions map." },
  { key: "footer", label: "Footer", description: "How You Can Help, Stay Informed, and the footer menus." },
  { key: "other", label: "Other", description: "Other settings that are not grouped yet." },
]

// Order, tab & title of each section; unlisted keys go to the "Other" tab.
const SECTIONS: { key: string; tab: SettingsTab; title: string; description: string }[] = [
  { key: "site", tab: "hero", title: "Identity & Hero", description: "Site name, hero text at the top of the landing page, and footer copyright." },
  { key: "nav.primary", tab: "header", title: "Main menu", description: "Large links on the left of the header (Research, Data, …)." },
  { key: "nav.secondary", tab: "header", title: "Secondary menu", description: "Small links on the right of the header." },
  { key: "nav.donate", tab: "header", title: "Donate button (header)", description: "Leave the link blank to hide the button." },
  { key: "nav.quick", tab: "header", title: "Quick Links (☰ menu)", description: "Shown after Sign In / Dashboard in the hamburger menu." },
  { key: "nav.filter_topics", tab: "header", title: "Topic filter (gear icon)", description: "Topics listed in the header filter panel." },
  { key: "home.what_we_do", tab: "home", title: "“What We Do” paragraph", description: "Intro text above the topic tiles." },
  { key: "home.projects_intro", tab: "home", title: "Programs & Initiatives intro", description: "Paragraph above the program cards." },
  { key: "home.global_reach", tab: "home", title: "Work Regions", description: "Title, paragraph, and map image." },
  { key: "home.how_you_can_help", tab: "footer", title: "How You Can Help (footer)", description: "Leave a button link blank to hide it." },
  { key: "home.stay_informed", tab: "footer", title: "Stay Informed (footer)", description: "Title and button of the email form." },
  { key: "footer", tab: "footer", title: "Footer", description: "Footer menus and the Our Work group (also used in the ☰ menu)." },
]
// Not used by the landing page right now — hidden to avoid confusion.
const HIDDEN_KEYS = new Set(["home.hero_insights"])

// English field labels (translated through t() at render time).
const FIELD_LABELS: Record<string, string> = {
  label: "Text",
  href: "Link",
  url: "Link",
  name: "Short name",
  fullName: "Full name",
  tagline: "Tagline",
  heroIntro: "Hero — small text (italic)",
  heroTitleStart: "Hero — title (start)",
  heroTitleLink: "Hero — title (highlighted part)",
  heroTitleEnd: "Hero — title (end)",
  heroImage: "Hero — image",
  heroImageAlt: "Hero — image alt text",
  copyright: "Copyright",
  title: "Title",
  intro: "Paragraph",
  description: "Description",
  mapImage: "Map image",
  mapAlt: "Map alt text",
  cta: "Main button — text",
  ctaHref: "Main button — link",
  secondary: "Second button — text",
  secondaryHref: "Second button — link",
  submit: "Button text",
  main: "Footer main menu",
  ourWork: "Our Work group title",
  regions: "Regions",
  topics: "Topics",
  centers: "Centers",
  offices: "Offices",
  additional: "Additional links",
  button: "Show as button",
  cookie: "Open in new tab",
}

const LONG_TEXT_KEYS = new Set(["intro", "description", "tagline"])

function humanize(key: string): string {
  return FIELD_LABELS[key] ?? key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase())
}

// New array item template: copies the shape of the first item with empty values.
function blankLike(value: Json | undefined): Json {
  if (value === undefined) return { label: "", href: "" }
  if (typeof value === "string") return ""
  if (typeof value === "number") return 0
  if (typeof value === "boolean") return false
  if (value === null) return null
  if (Array.isArray(value)) return []
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, blankLike(v)]))
}

function ValueEditor({
  id,
  name,
  value,
  onChange,
  disabled,
}: {
  id: string
  name: string
  value: Json
  onChange: (value: Json) => void
  disabled: boolean
}) {
  const { t } = useI18n()
  const label = t(humanize(name))
  if (typeof value === "string") {
    if (/image$/i.test(name)) {
      return <ImageField id={id} label={label} value={value} onChange={onChange} />
    }
    const long = LONG_TEXT_KEYS.has(name) || name === "" || value.length > 90
    return (
      <div className="space-y-1.5">
        {name && <Label htmlFor={id}>{label}</Label>}
        {long ? (
          <textarea
            id={id}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            rows={Math.min(10, Math.max(3, Math.ceil(value.length / 90)))}
            className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          />
        ) : (
          <Input id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
        )}
      </div>
    )
  }

  if (typeof value === "boolean") {
    return (
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={value} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        {label}
      </label>
    )
  }

  if (typeof value === "number") {
    return (
      <div className="space-y-1.5">
        <Label htmlFor={id}>{label}</Label>
        <Input id={id} type="number" value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} />
      </div>
    )
  }

  if (Array.isArray(value)) {
    const move = (from: number, to: number) => {
      const next = [...value]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      onChange(next)
    }
    return (
      <fieldset className="space-y-2">
        {name && <legend className="mb-2 text-sm font-medium">{label}</legend>}
        {value.length === 0 && <p className="text-xs text-muted-foreground">{t("No items yet.")}</p>}
        {value.map((item, i) => (
          <div key={i} className="flex items-start gap-2 rounded-lg border p-3">
            <div className="min-w-0 flex-1">
              <ValueEditor
                id={`${id}-${i}`}
                name=""
                value={item}
                disabled={disabled}
                onChange={(v) => onChange(value.map((old, j) => (j === i ? v : old)))}
              />
            </div>
            <div className="flex shrink-0 flex-col gap-1">
              <Button type="button" variant="ghost" size="icon" aria-label={t("Move up")} disabled={disabled || i === 0} onClick={() => move(i, i - 1)}>
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button type="button" variant="ghost" size="icon" aria-label={t("Move down")} disabled={disabled || i === value.length - 1} onClick={() => move(i, i + 1)}>
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button type="button" variant="ghost" size="icon" aria-label={t("Remove")} disabled={disabled} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
        {!disabled && (
          <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, blankLike(value[0])])}>
            <Plus className="mr-1 h-4 w-4" />
            {t("Add")}
          </Button>
        )}
      </fieldset>
    )
  }

  if (value && typeof value === "object") {
    const entries = Object.entries(value)
    // Objek kecil berisi string saja (mis. {label, href}) → satu baris grid.
    const flat = entries.every(([, v]) => typeof v === "string" || typeof v === "boolean")
    const body = (
      <div className={flat ? "grid gap-3 sm:grid-cols-2" : "space-y-4"}>
        {entries.map(([k, v]) => (
          <div key={k} className={flat && typeof v === "string" && (LONG_TEXT_KEYS.has(k) || v.length > 90) ? "sm:col-span-2" : undefined}>
            <ValueEditor id={`${id}-${k}`} name={k} value={v} disabled={disabled} onChange={(nv) => onChange({ ...value, [k]: nv })} />
          </div>
        ))}
      </div>
    )
    if (!name) return body
    return (
      <fieldset className="space-y-2 rounded-lg border p-3">
        <legend className="px-1 text-sm font-medium">{label}</legend>
        {body}
      </fieldset>
    )
  }

  return null
}

function SettingCard({
  settingKey,
  title,
  description,
  initial,
  canWrite,
  onSaved,
  onDirtyChange,
  notice,
}: {
  settingKey: string
  title: string
  description: string
  notice?: string
  initial: Json
  canWrite: boolean
  onSaved: (key: string, value: Json) => void
  onDirtyChange: (key: string, dirty: boolean) => void
}) {
  const { t } = useI18n()
  const [draft, setDraft] = useState<Json>(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)

  useEffect(() => {
    onDirtyChange(settingKey, dirty)
  }, [settingKey, dirty, onDirtyChange])

  const save = async () => {
    setSaving(true)
    setError("")
    try {
      await settingsApi.update(settingKey, draft)
      onSaved(settingKey, draft)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        setError(t("Missing the settings:write permission. If it was just granted, log out and log in again."))
      } else {
        setError(e instanceof ApiError ? t(e.message) : t("Failed to save."))
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card id={`setting-${settingKey}`}>
      <CardHeader>
        <CardTitle className="text-base">{t(title)}</CardTitle>
        <CardDescription>{t(description)}</CardDescription>
        {notice && <p className="text-xs text-amber-600 dark:text-amber-400">{notice}</p>}
      </CardHeader>
      <CardContent className="space-y-4">
        <ValueEditor id={settingKey} name="" value={draft} onChange={setDraft} disabled={!canWrite || saving} />
        {error && <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>}
        {canWrite && (
          <div className="flex items-center gap-2">
            <Button type="button" onClick={save} disabled={!dirty || saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("Save")}
            </Button>
            {dirty && !saving && (
              <Button type="button" variant="ghost" onClick={() => setDraft(initial)}>
                {t("Discard")}
              </Button>
            )}
            {saved && (
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                <Check className="h-4 w-4" /> {t("Saved")}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default function AdminSettings() {
  const { hasPermission } = useAuth()
  const { t } = useI18n()
  const canView = hasPermission("settings:read")
  const canWrite = hasPermission("settings:write")
  const [settings, setSettings] = useState<Record<string, Json> | null>(null)
  const [error, setError] = useState("")
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(() => new Set())
  const [inputLang, setInputLang] = useState<Lang>("en")
  const [searchParams, setSearchParams] = useSearchParams()

  useEffect(() => {
    if (!canView) return
    settingsApi
      .list()
      .then((res) => setSettings(res.settings as Record<string, Json>))
      .catch((e: unknown) => setError(e instanceof ApiError ? e.message : "Failed to load settings."))
  }, [canView])

  const onSaved = useCallback((key: string, value: Json) => {
    setSettings((prev) => (prev ? { ...prev, [key]: value } : prev))
  }, [])

  const onDirtyChange = useCallback((key: string, dirty: boolean) => {
    setDirtyKeys((prev) => {
      if (prev.has(key) === dirty) return prev
      const next = new Set(prev)
      if (dirty) next.add(key)
      else next.delete(key)
      return next
    })
  }, [])

  // Warn before closing / reloading the browser tab with unsaved changes.
  useEffect(() => {
    if (dirtyKeys.size === 0) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirtyKeys])

  if (!canView) {
    return (
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">{t("Settings")}</h1>
        <p className="text-sm text-muted-foreground">{t("You don't have permission to view settings.")}</p>
      </div>
    )
  }

  // Base keys only; "<key>@<lang>" rows are the translations of a base key.
  const baseKeys = settings ? Object.keys(settings).filter((k) => !k.includes("@")) : []
  const known = new Set(SECTIONS.map((s) => s.key))
  const sections = settings
    ? [
        ...SECTIONS.filter((s) => baseKeys.includes(s.key)),
        ...baseKeys
          .filter((k) => !known.has(k) && !HIDDEN_KEYS.has(k))
          .map((k) => ({ key: k, tab: "other" as SettingsTab, title: k, description: "" })),
      ]
    : []
  // Key that the active input language reads/writes.
  const storageKey = (key: string, lang: Lang) => (lang === "en" ? key : `${key}@${lang}`)
  const isDirty = (key: string) => dirtyKeys.has(storageKey(key, "en")) || dirtyKeys.has(storageKey(key, "id"))
  const tabs = TABS.map((tb) => ({
    ...tb,
    count: sections.filter((s) => s.tab === tb.key).length,
    dirty: sections.some((s) => s.tab === tb.key && isDirty(s.key)),
  })).filter((tb) => tb.count > 0 || (!settings && tb.key !== "other"))
  const requested = searchParams.get("tab") as SettingsTab | null
  const tab = tabs.find((tb) => tb.key === requested)?.key ?? "hero"
  const activeTab = TABS.find((tb) => tb.key === tab)!

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("Settings")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("Texts, menus, and links on the home page. Internal links start with “/” (e.g. /research); external links use https://.")}
          {!canWrite && ` ${t("You can only view.")}`}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-lg border bg-muted/30 p-1">
          {tabs.map((tb) => (
            <button
              key={tb.key}
              type="button"
              onClick={() => setSearchParams(tb.key === "hero" ? {} : { tab: tb.key })}
              className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                tab === tb.key
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t(tb.label)}
              <span className="inline-flex min-w-5 justify-center rounded-full bg-primary/10 px-1.5 text-[10px] font-semibold text-primary">
                {tb.count}
              </span>
              {tb.dirty && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" title={t("Unsaved changes")} />}
            </button>
          ))}
        </div>
        <InputLanguageTabs value={inputLang} onChange={setInputLang} />
      </div>

      {error && <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{t(error)}</div>}

      {!settings && !error && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> {t("Loading…")}
        </div>
      )}

      {settings && (
        <p className="text-sm text-muted-foreground">
          {t(activeTab.description)}{" "}
          {inputLang === "id"
            ? t("You are editing the Indonesian version.")
            : t("You are editing the English version (default).")}
        </p>
      )}

      {/* Every tab and language stays mounted (only hidden) so unsaved drafts
          survive switching tabs or input language. */}
      {(["en", "id"] as Lang[]).map((lang) =>
        sections.map((s) => {
          const key = storageKey(s.key, lang)
          const missing = lang !== "en" && !(key in settings!)
          return (
            <div key={key} hidden={s.tab !== tab || lang !== inputLang}>
              <SettingCard
                settingKey={key}
                title={s.title}
                description={s.description}
                initial={settings![key] ?? settings![s.key]}
                canWrite={canWrite}
                onSaved={onSaved}
                onDirtyChange={onDirtyChange}
                notice={missing ? t("No Indonesian version yet — starting from the English text.") : undefined}
              />
            </div>
          )
        }),
      )}
    </div>
  )
}
