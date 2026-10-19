// AdminSettings edits the site_settings key/value store that drives the
// landing page copy, navigation and footer. Each setting is a free-form JSON
// document, so the form is generated from the value's shape: strings become
// inputs/textareas, arrays become add/remove/reorder lists, objects become
// grouped fields. Every section saves independently (PUT /api/settings/:key).
// Layout mirrors AdminContent: segmented tab navbar, active tab in ?tab=
// (client-side only — no reload; back/refresh keep the tab).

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

type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

type SettingsTab = "hero" | "header" | "home" | "footer" | "other"

const TABS: { key: SettingsTab; label: string; description: string }[] = [
  { key: "hero", label: "Identitas & Hero", description: "Nama situs, teks hero di bagian atas landing, dan copyright." },
  { key: "header", label: "Header", description: "Menu header, tombol Donate, menu ☰, dan filter topik." },
  { key: "home", label: "Beranda", description: "Paragraf intro tiap bagian dan peta Wilayah Kerja." },
  { key: "footer", label: "Footer", description: "How You Can Help, Stay Informed, dan menu footer." },
  { key: "other", label: "Lainnya", description: "Setting lain yang belum dikelompokkan." },
]

// Urutan, tab & judul section; key yang tidak terdaftar masuk tab "Lainnya".
const SECTIONS: { key: string; tab: SettingsTab; title: string; description: string }[] = [
  { key: "site", tab: "hero", title: "Identitas & Hero", description: "Nama situs, teks hero di bagian atas landing, dan copyright footer." },
  { key: "nav.primary", tab: "header", title: "Menu utama", description: "Link besar di header kiri (Research, Data, …)." },
  { key: "nav.secondary", tab: "header", title: "Menu sekunder", description: "Link kecil di header kanan." },
  { key: "nav.donate", tab: "header", title: "Tombol Donate (header)", description: "Kosongkan link untuk menyembunyikan tombol." },
  { key: "nav.quick", tab: "header", title: "Quick Links (menu ☰)", description: "Tampil setelah Sign In / Dashboard di menu hamburger." },
  { key: "nav.filter_topics", tab: "header", title: "Filter topik (ikon gear)", description: "Daftar topik di panel filter header." },
  { key: "home.what_we_do", tab: "home", title: "Paragraf “Apa Yang kita lakukan”", description: "Teks pembuka di atas tile topik." },
  { key: "home.projects_intro", tab: "home", title: "Intro Program & Inisiatif", description: "Paragraf di atas kartu program." },
  { key: "home.global_reach", tab: "home", title: "Wilayah Kerja", description: "Judul, paragraf, dan gambar peta." },
  { key: "home.how_you_can_help", tab: "footer", title: "How You Can Help (footer)", description: "Kosongkan link tombol untuk menyembunyikannya." },
  { key: "home.stay_informed", tab: "footer", title: "Stay Informed (footer)", description: "Judul dan tombol form email." },
  { key: "footer", tab: "footer", title: "Footer", description: "Menu footer dan grup Our Work (juga dipakai di menu ☰)." },
]
// Tidak dipakai landing saat ini — disembunyikan agar tidak membingungkan.
const HIDDEN_KEYS = new Set(["home.hero_insights"])

const FIELD_LABELS: Record<string, string> = {
  label: "Teks",
  href: "Link",
  url: "Link",
  name: "Nama singkat",
  fullName: "Nama lengkap",
  tagline: "Tagline",
  heroIntro: "Hero — teks kecil (miring)",
  heroTitleStart: "Hero — judul (awal)",
  heroTitleLink: "Hero — judul (bagian berwarna)",
  heroTitleEnd: "Hero — judul (akhir)",
  heroImage: "Hero — gambar",
  heroImageAlt: "Hero — teks alternatif gambar",
  copyright: "Copyright",
  title: "Judul",
  intro: "Paragraf",
  description: "Deskripsi",
  mapImage: "Gambar peta",
  mapAlt: "Teks alternatif peta",
  cta: "Tombol utama — teks",
  ctaHref: "Tombol utama — link",
  secondary: "Tombol kedua — teks",
  secondaryHref: "Tombol kedua — link",
  submit: "Teks tombol",
  main: "Menu utama footer",
  ourWork: "Judul grup Our Work",
  regions: "Regions",
  topics: "Topics",
  centers: "Centers",
  offices: "Kantor",
  additional: "Link tambahan",
  button: "Tampil sebagai tombol",
  cookie: "Buka di tab baru",
}

const LONG_TEXT_KEYS = new Set(["intro", "description", "tagline"])

function humanize(key: string): string {
  return FIELD_LABELS[key] ?? key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase())
}

// Template item baru untuk array: salin bentuk item pertama dengan nilai kosong.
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
  if (typeof value === "string") {
    if (/image$/i.test(name)) {
      return <ImageField id={id} label={humanize(name)} value={value} onChange={onChange} />
    }
    const long = LONG_TEXT_KEYS.has(name) || name === "" || value.length > 90
    return (
      <div className="space-y-1.5">
        {name && <Label htmlFor={id}>{humanize(name)}</Label>}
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
        {humanize(name)}
      </label>
    )
  }

  if (typeof value === "number") {
    return (
      <div className="space-y-1.5">
        <Label htmlFor={id}>{humanize(name)}</Label>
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
        {name && <legend className="mb-2 text-sm font-medium">{humanize(name)}</legend>}
        {value.length === 0 && <p className="text-xs text-muted-foreground">Belum ada item.</p>}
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
              <Button type="button" variant="ghost" size="icon" aria-label="Naikkan" disabled={disabled || i === 0} onClick={() => move(i, i - 1)}>
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button type="button" variant="ghost" size="icon" aria-label="Turunkan" disabled={disabled || i === value.length - 1} onClick={() => move(i, i + 1)}>
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button type="button" variant="ghost" size="icon" aria-label="Hapus" disabled={disabled} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </div>
        ))}
        {!disabled && (
          <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, blankLike(value[0])])}>
            <Plus className="mr-1 h-4 w-4" />
            Tambah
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
        <legend className="px-1 text-sm font-medium">{humanize(name)}</legend>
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
}: {
  settingKey: string
  title: string
  description: string
  initial: Json
  canWrite: boolean
  onSaved: (key: string, value: Json) => void
  onDirtyChange: (key: string, dirty: boolean) => void
}) {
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
        setError("Tidak punya izin settings:write. Jika izin baru ditambahkan, logout lalu login lagi.")
      } else {
        setError(e instanceof ApiError ? e.message : "Gagal menyimpan.")
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card id={`setting-${settingKey}`}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ValueEditor id={settingKey} name="" value={draft} onChange={setDraft} disabled={!canWrite || saving} />
        {error && <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>}
        {canWrite && (
          <div className="flex items-center gap-2">
            <Button type="button" onClick={save} disabled={!dirty || saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Simpan
            </Button>
            {dirty && !saving && (
              <Button type="button" variant="ghost" onClick={() => setDraft(initial)}>
                Batalkan
              </Button>
            )}
            {saved && (
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                <Check className="h-4 w-4" /> Tersimpan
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
  const canView = hasPermission("settings:read")
  const canWrite = hasPermission("settings:write")
  const [settings, setSettings] = useState<Record<string, Json> | null>(null)
  const [error, setError] = useState("")
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(() => new Set())
  const [searchParams, setSearchParams] = useSearchParams()

  useEffect(() => {
    if (!canView) return
    settingsApi
      .list()
      .then((res) => setSettings(res.settings as Record<string, Json>))
      .catch((e: unknown) => setError(e instanceof ApiError ? e.message : "Gagal memuat settings."))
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

  // Peringatan saat menutup / reload tab browser dengan perubahan belum disimpan.
  useEffect(() => {
    if (dirtyKeys.size === 0) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirtyKeys])

  if (!canView) {
    return (
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">You don&apos;t have permission to view settings.</p>
      </div>
    )
  }

  const known = new Set(SECTIONS.map((s) => s.key))
  const sections = settings
    ? [
        ...SECTIONS.filter((s) => s.key in settings),
        ...Object.keys(settings)
          .filter((k) => !known.has(k) && !HIDDEN_KEYS.has(k))
          .map((k) => ({ key: k, tab: "other" as SettingsTab, title: k, description: "" })),
      ]
    : []
  const tabs = TABS.map((t) => ({
    ...t,
    count: sections.filter((s) => s.tab === t.key).length,
    dirty: sections.some((s) => s.tab === t.key && dirtyKeys.has(s.key)),
  })).filter((t) => t.count > 0 || (!settings && t.key !== "other"))
  const requested = searchParams.get("tab") as SettingsTab | null
  const tab = tabs.find((t) => t.key === requested)?.key ?? "hero"
  const activeTab = TABS.find((t) => t.key === tab)!

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Teks, menu, dan link di halaman depan. Link internal diawali “/” (mis. /research); link luar memakai https://.
          {!canWrite && " Anda hanya bisa melihat."}
        </p>
      </div>

      <div className="inline-flex flex-wrap gap-1 rounded-lg border bg-muted/30 p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSearchParams(t.key === "hero" ? {} : { tab: t.key })}
            className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === t.key
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
            <span className="inline-flex min-w-5 justify-center rounded-full bg-primary/10 px-1.5 text-[10px] font-semibold text-primary">
              {t.count}
            </span>
            {t.dirty && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" title="Ada perubahan belum disimpan" />}
          </button>
        ))}
      </div>

      {error && <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</div>}

      {!settings && !error && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Memuat…
        </div>
      )}

      {settings && <p className="text-sm text-muted-foreground">{activeTab.description}</p>}

      {/* Semua tab tetap ter-mount (hanya disembunyikan) supaya draft yang
          belum disimpan tidak hilang saat berpindah tab. */}
      {sections.map((s) => (
        <div key={s.key} hidden={s.tab !== tab}>
          <SettingCard
            settingKey={s.key}
            title={s.title}
            description={s.description}
            initial={settings![s.key]}
            canWrite={canWrite}
            onSaved={onSaved}
            onDirtyChange={onDirtyChange}
          />
        </div>
      ))}
    </div>
  )
}
