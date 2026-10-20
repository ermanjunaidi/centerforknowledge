// AdminContent is a tabbed CRUD page over the website content catalog:
// topics, initiatives, resources, and regions. Mirrors the manual segmented
// tab pattern from AdminUsers (no shadcn Tabs in this template).

import { useCallback, useEffect, useState } from "react"
import { Loader2, Plus, Search, Edit2, Trash2 } from "lucide-react"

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
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { ModalShell } from "@/components/UserModal"
import ImageField from "@/components/ImageField"
import {
  ApiError,
  initiativesApi,
  regionsApi,
  resourcesApi,
  topicsApi,
} from "@/lib/api"
import type {
  Initiative,
  Region,
  Resource,
  ResourceType,
  Topic,
  TopicDisplay,
} from "@/lib/types"
import { useAuth } from "@/context/auth-context"
import { type Lang, useI18n } from "@/i18n/i18n-context"
import InputLanguageTabs from "@/components/InputLanguageTabs"
import { PaginationAdvanced } from "@/components/ui/pagination"

type ContentTab = "topics" | "initiatives" | "resources" | "regions"

type AnyItem = Topic | Initiative | Resource | Region

interface FormState {
  tab: ContentTab
  mode: "create" | "edit"
  item: AnyItem | null
}

const RESOURCE_TYPES: ResourceType[] = [
  "insights",
  "research",
  "technical_perspectives",
]

const TOPIC_DISPLAYS: TopicDisplay[] = ["tile", "link", "hidden"]

const TAB_LABELS: Record<ContentTab, string> = {
  topics: "Topics",
  initiatives: "Initiatives",
  resources: "Resources",
  regions: "Regions",
}

const ENTITY_LABELS: Record<ContentTab, string> = {
  topics: "topic",
  initiatives: "initiative",
  resources: "resource",
  regions: "region",
}

const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  insights: "Insights",
  research: "Research",
  technical_perspectives: "Technical Perspectives",
}

function fmtDate(input: string | null | undefined): string {
  if (!input) return ""
  try {
    const d = new Date(input)
    if (Number.isNaN(d.valueOf())) return ""
    return d.toISOString().slice(0, 10)
  } catch {
    return ""
  }
}

export default function AdminContent() {
  const { hasPermission } = useAuth()
  // Alias "tr": this file already uses `t` for loop/tab variables.
  const { t: tr } = useI18n()
  const canView = hasPermission("content:read")
  const canWrite = hasPermission("content:write")
  const canDelete = hasPermission("content:delete")

  const [tab, setTab] = useState<ContentTab>("topics")

  const [topics, setTopics] = useState<Topic[]>([])
  const [initiatives, setInitiatives] = useState<Initiative[]>([])
  const [resources, setResources] = useState<Resource[]>([])
  const [regions, setRegions] = useState<Region[]>([])

  const [loading, setLoading] = useState(canView)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)

  const [form, setForm] = useState<FormState | null>(null)
  const [confirm, setConfirm] = useState<FormState | null>(null)

  // The effect owns the fetch (inline async IIFE) so no setState runs
  // synchronously during the effect (react-hooks/set-state-in-effect).
  // Manual reloads after a mutation bump a nonce to re-run it.
  const [reloadNonce, setReloadNonce] = useState(0)

  useEffect(() => {
    if (!canView) return
    let cancelled = false
    void (async () => {
      try {
        const [t, i, r, rg] = await Promise.all([
          topicsApi.list(),
          initiativesApi.list(),
          resourcesApi.list(),
          regionsApi.list(),
        ])
        if (cancelled) return
        setTopics(t.topics ?? [])
        setInitiatives(i.initiatives ?? [])
        setResources(r.resources ?? [])
        setRegions(rg.regions ?? [])
        setError(null)
      } catch (e) {
        if (cancelled) return
        setError(
          e instanceof ApiError
            ? `${e.message} (HTTP ${e.status})`
            : "Failed to load content",
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [canView, reloadNonce])

  const reloadContent = useCallback(() => {
    setLoading(true)
    setError(null)
    setReloadNonce((n) => n + 1)
  }, [])

  const handleSaved = () => {
    setForm(null)
    reloadContent()
  }

  const handleDelete = async () => {
    if (!confirm) return
    const { tab: t, item } = confirm
    try {
      if (item) {
        switch (t) {
          case "topics":
            await topicsApi.remove(item.id)
            break
          case "initiatives":
            await initiativesApi.remove(item.id)
            break
          case "resources":
            await resourcesApi.remove(item.id)
            break
          case "regions":
            await regionsApi.remove(item.id)
            break
        }
      }
    } catch (e) {
      setError(
        e instanceof ApiError
          ? `${e.message} (HTTP ${e.status})`
          : "Delete failed",
      )
    } finally {
      setConfirm(null)
      reloadContent()
    }
  }

  // Declared BEFORE the `!canView` early return below: a hook must never be
  // called conditionally (react-hooks/rules-of-hooks). It only depends on
  // state that already exists above this point.
  const list = useCallback(
    (t: ContentTab): AnyItem[] => {
      const q = search.trim().toLowerCase()
      const match = (vals: string[]) =>
        !q || vals.some((v) => v.toLowerCase().includes(q))
      switch (t) {
        case "topics":
          return topics.filter((x) => match([x.name, x.slug, x.description]))
        case "initiatives":
          return initiatives.filter((x) => match([x.title, x.slug, x.tagline]))
        case "resources":
          return resources.filter((x) =>
            match([x.title, x.slug, x.resource_type, x.topic?.name ?? ""]),
          )
        case "regions":
          return regions.filter((x) => match([x.name, x.slug]))
      }
    },
    [search, topics, initiatives, resources, regions],
  )

  if (!canView) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{tr("Content")}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {tr("You don't have permission to manage content.")}
          </p>
        </div>
      </div>
    )
  }

  const tabs: { key: ContentTab; label: string; count: number }[] = [
    { key: "topics", label: tr(TAB_LABELS.topics), count: topics.length },
    { key: "initiatives", label: tr(TAB_LABELS.initiatives), count: initiatives.length },
    { key: "resources", label: tr(TAB_LABELS.resources), count: resources.length },
    { key: "regions", label: tr(TAB_LABELS.regions), count: regions.length },
  ]

  // ─── Pagination tabel ─────────────────────────────────────────────────
  const PER_PAGE = 10

  const current = list(tab)
  const pageCount = Math.max(1, Math.ceil(current.length / PER_PAGE))
  const safePage = Math.min(page, pageCount)
  const paged = current.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{tr("Content")}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {tr("Manage the topics, initiatives, resources and regions shown on the public website.")}
          </p>
        </div>
        {canWrite && (
          <Button onClick={() => setForm({ tab, mode: "create", item: null })}>
            <Plus className="mr-2 h-4 w-4" />
            {tr("New {entity}", { entity: tr(ENTITY_LABELS[tab]) })}
          </Button>
        )}
      </div>

      <div className="inline-flex flex-wrap rounded-lg border bg-muted/30 p-1 gap-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => {
              setTab(t.key)
              setPage(1)
            }}
            className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === t.key
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
            <span className="inline-flex min-w-5 justify-center rounded-full bg-primary/10 px-1.5 text-[10px] font-semibold text-primary">
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {tr(error)}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">{tr(TAB_LABELS[tab])}</CardTitle>
            <CardDescription>
              {tab === "topics" && tr("Focus areas shown on the landing page (tile / link / hidden).")}
              {tab === "initiatives" && tr("Programs and coalitions.")}
              {tab === "resources" && tr("Articles: insights, research, technical perspectives.")}
              {tab === "regions" && tr("Work regions.")}
            </CardDescription>
          </div>
          <div className="relative w-full shrink-0 sm:w-56">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder={tr("Search…")}
              className="pl-8"
            />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : current.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              {tr("No {items} found.", { items: tr(TAB_LABELS[tab]).toLowerCase() })}
            </p>
          ) : (
            <>
              <ContentTable
                tab={tab}
                items={paged}
                canWrite={canWrite}
                canDelete={canDelete}
                onEdit={(item) =>
                  setForm({ tab, mode: "edit", item })
                }
                onDelete={(item) =>
                  setConfirm({ tab, mode: "edit", item })
                }
              />

              {/* Pagination */}
              <PaginationAdvanced
                page={safePage}
                total={current.length}
                pageSize={PER_PAGE}
                onPageChange={(newPage, newSize) => {
                  setPage(newPage)
                  if (newSize && newSize !== PER_PAGE) {
                    // Page size change - recalculate
                    const newPageCount = Math.ceil(current.length / newSize)
                    setPage(Math.min(safePage, newPageCount))
                  }
                }}
                itemLabel={tr("items")}
              />
            </>
          )}
        </CardContent>
      </Card>

      {!canWrite && (
        <p className="text-xs text-muted-foreground">
          {tr("You can view content but cannot create or edit it.")}
        </p>
      )}

      {form && (
        <ContentFormModal
          tab={form.tab}
          mode={form.mode}
          item={form.item}
          topics={topics}
          onClose={() => setForm(null)}
          onSaved={handleSaved}
        />
      )}

      <ConfirmDialog
        open={!!confirm}
        title={tr("Delete {entity}", { entity: tr(confirm ? ENTITY_LABELS[confirm.tab] : "item") })}
        description={
          <>
            {tr("Are you sure you want to delete")}{" "}
            <span className="font-medium">
              {confirm?.tab === "resources"
                ? (confirm?.item as Resource | null)?.title
                : (confirm?.item as { name?: string; title?: string } | null)
                    ?.name ??
                  (confirm?.item as { name?: string; title?: string } | null)
                    ?.title}
            </span>
            ? {tr("This cannot be undone.")}
          </>
        }
        confirmLabel={tr("Delete")}
        destructive
        onClose={(ok) => {
          if (ok) void handleDelete()
          else setConfirm(null)
        }}
      />
    </div>
  )
}

// ─── Per-type table ───────────────────────────────────────────────────────────

function ContentTable({
  tab,
  items,
  canWrite,
  canDelete,
  onEdit,
  onDelete,
}: {
  tab: ContentTab
  items: AnyItem[]
  canWrite: boolean
  canDelete: boolean
  onEdit: (item: AnyItem) => void
  onDelete: (item: AnyItem) => void
}) {
  const { t } = useI18n()
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("Name")}</TableHead>
          {tab === "topics" && <TableHead>{t("Slug")}</TableHead>}
          {tab === "topics" && <TableHead>{t("Display")}</TableHead>}
          {tab === "topics" && <TableHead>{t("Color")}</TableHead>}
          {tab === "initiatives" && <TableHead>{t("Slug")}</TableHead>}
          {tab === "initiatives" && <TableHead>{t("Part of")}</TableHead>}
          {tab === "resources" && <TableHead>{t("Type")}</TableHead>}
          {tab === "resources" && <TableHead>{t("Journal / Citations")}</TableHead>}
          {tab === "resources" && <TableHead>{t("Topic")}</TableHead>}
          {tab === "resources" && <TableHead>{t("Featured")}</TableHead>}
          {tab === "regions" && <TableHead>{t("Slug")}</TableHead>}
          {(canWrite || canDelete) && (
            <TableHead className="text-right">{t("Actions")}</TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id}>
            <TableCell className="font-medium">
              {"title" in item ? item.title : item.name}
            </TableCell>
            {tab === "topics" && (
              <>
                <TableCell className="text-muted-foreground">
                  {item.slug}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{t((item as Topic).display)}</Badge>
                </TableCell>
                <TableCell>
                  <span
                    className="inline-block h-4 w-4 rounded-full border"
                    style={{ backgroundColor: (item as Topic).color }}
                  />
                </TableCell>
              </>
            )}
            {tab === "initiatives" && (
              <>
                <TableCell className="text-muted-foreground">
                  {item.slug}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {(item as Initiative).topic?.name ?? "—"}
                </TableCell>
              </>
            )}
            {tab === "resources" && (
              <>
                <TableCell>
                  <Badge variant="secondary">
                    {t(RESOURCE_TYPE_LABELS[(item as Resource).resource_type] ?? (item as Resource).resource_type)}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {((item as Resource).journal || "—") +
                    ((item as Resource).citations > 0
                      ? ` · ${t("Cited by {count}", { count: (item as Resource).citations })}`
                      : "")}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {(item as Resource).topic?.name ?? "—"}
                </TableCell>
                <TableCell>
                  {(item as Resource).featured ? (
                    <Badge>{t("Featured")}</Badge>
                  ) : (
                    <span className="text-muted-foreground text-sm">—</span>
                  )}
                </TableCell>
              </>
            )}
            {tab === "regions" && (
              <TableCell className="text-muted-foreground">
                {item.slug}
              </TableCell>
            )}
            {(canWrite || canDelete) && (
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  {canWrite && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEdit(item)}
                      aria-label={t("Edit")}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                  )}
                  {canDelete && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => onDelete(item)}
                      aria-label={t("Delete")}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

// ─── Shared create/edit form ─────────────────────────────────────────────────

function ContentFormModal({
  tab,
  mode,
  item,
  topics,
  onClose,
  onSaved,
}: {
  tab: ContentTab
  mode: "create" | "edit"
  item: AnyItem | null
  topics: Topic[]
  onClose: () => void
  onSaved: () => void
}) {
  // Parent mounts this modal only while `form` is non-null, so every mount
  // already carries its target `item`. Deriving the initial form state from
  // `item` with lazy useState initializers removes the reset-on-open effect
  // (react-hooks/set-state-in-effect) without changing behaviour.
  const { t: tr } = useI18n()
  const t = (item ?? {}) as Partial<Topic>
  const i = (item ?? {}) as Partial<Initiative>
  const r = (item ?? {}) as Partial<Resource>

  // Input language: English edits the base fields; Indonesian edits
  // translations.id (blank = falls back to English on the public site).
  const [inputLang, setInputLang] = useState<Lang>("en")
  const [idText, setIdText] = useState<Record<string, string>>(
    () => ({ ...(item?.translations?.id ?? {}) }),
  )

  const [name, setName] = useState(t.name ?? "")
  const [title, setTitle] = useState(i.title ?? "")
  const [slug, setSlug] = useState(item?.slug ?? "")
  const [description, setDescription] = useState(t.description ?? "")
  const [tagline, setTagline] = useState(i.tagline ?? "")
  const [url, setUrl] = useState(i.url ?? "")
  const [color, setColor] = useState(t.color ?? "#0094f0")
  const [image, setImage] = useState(t.image ?? i.image ?? "")
  const [alt, setAlt] = useState(t.alt ?? i.alt ?? "")
  const [display, setDisplay] = useState<TopicDisplay>(t.display ?? "tile")
  const [sortOrder, setSortOrder] = useState(t.sort_order ?? 0)
  const [resourceType, setResourceType] = useState<ResourceType>(
    r.resource_type ?? "insights",
  )
  const [summary, setSummary] = useState(r.summary ?? "")
  const [featured, setFeatured] = useState(r.featured ?? false)
  const [publishedDate, setPublishedDate] = useState(fmtDate(r.published_date))
  // Scholar metadata (artikel research) — isi data asli, bukan dummy.
  const [authors, setAuthors] = useState(r.authors ?? "")
  const [journal, setJournal] = useState(r.journal ?? "")
  const [doi, setDoi] = useState(r.doi ?? "")
  const [sourceUrl, setSourceUrl] = useState(r.source_url ?? "")
  const [citations, setCitations] = useState(
    r.citations ? String(r.citations) : "",
  )
  const [versionsCount, setVersionsCount] = useState(
    r.versions_count ? String(r.versions_count) : "",
  )
  const [topicID, setTopicID] = useState<string>(
    r.topic_id != null ? String(r.topic_id) : "",
  )
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const entityLabel = tr(ENTITY_LABELS[tab])

  // Binds a translatable text field to the base value (English) or to the
  // Indonesian translation, depending on the selected input language.
  const tx = (key: string, base: string, setBase: (v: string) => void) =>
    inputLang === "en"
      ? { value: base, onChange: (v: string) => setBase(v), placeholder: undefined as string | undefined }
      : {
          value: idText[key] ?? "",
          onChange: (v: string) => setIdText((prev) => ({ ...prev, [key]: v })),
          placeholder: base || undefined,
        }
  const langTag = inputLang === "id" ? " (ID)" : ""
  const translations = { id: idText }

  const handleSave = async () => {
    setFormError(null)
    setSaving(true)
    const finalSlug = slug.trim() || null
    try {
      switch (tab) {
        case "topics": {
          const payload = {
            name: name.trim(),
            slug: finalSlug ?? undefined,
            description,
            color,
            image,
            alt,
            display,
            sort_order: Number(sortOrder) || 0,
            translations,
          }
          if (mode === "create") await topicsApi.create(payload)
          else if (item) await topicsApi.update(item.id, payload)
          break
        }
        case "initiatives": {
          const payload = {
            title: title.trim(),
            slug: finalSlug ?? undefined,
            tagline,
            url,
            image,
            alt,
            topic_id: topicID ? Number(topicID) : 0,
            translations,
          }
          if (mode === "create") await initiativesApi.create(payload)
          else if (item) await initiativesApi.update(item.id, payload)
          break
        }
        case "resources": {
          const dateISO = publishedDate
            ? new Date(`${publishedDate}T00:00:00Z`).toISOString()
            : null
          const payload = {
            title: title.trim(),
            slug: finalSlug ?? undefined,
            resource_type: resourceType,
            summary,
            featured,
            published_date: dateISO,
            clear_published_date: !publishedDate,
            authors,
            journal,
            doi,
            source_url: sourceUrl,
            citations: Number(citations) || 0,
            versions_count: Number(versionsCount) || 0,
            topic_id: topicID ? Number(topicID) : 0,
            translations,
          }
          if (mode === "create") await resourcesApi.create(payload)
          else if (item) await resourcesApi.update(item.id, payload)
          break
        }
        case "regions": {
          const payload = { name: name.trim(), slug: finalSlug ?? undefined, translations }
          if (mode === "create") await regionsApi.create(payload)
          else if (item) await regionsApi.update(item.id, payload)
          break
        }
      }
      onSaved()
    } catch (e) {
      setFormError(
        e instanceof ApiError
          ? `${e.message} (HTTP ${e.status})`
          : e instanceof Error
          ? e.message
          : tr("Save failed"),
      )
    } finally {
      setSaving(false)
    }
  }

  const primary =
    tab === "initiatives" || tab === "resources" ? title : name

  return (
    <ModalShell
      open
      onClose={onClose}
      title={mode === "create" ? tr("Create {entity}", { entity: entityLabel }) : tr("Edit {entity}", { entity: entityLabel })}
      description={
        mode === "create"
          ? tr("Add a new {entity}. Leave the slug blank to auto-generate it.", { entity: entityLabel })
          : tr("Update {entity} details.", { entity: entityLabel })
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {tr("Cancel")}
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {tr("Saving...")}
              </>
            ) : mode === "create" ? (
              tr("Create")
            ) : (
              tr("Save")
            )}
          </Button>
        </>
      }
    >
      {formError && (
        <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {tr(formError)}
        </div>
      )}

      <div className="space-y-1">
        <InputLanguageTabs value={inputLang} onChange={setInputLang} />
        {inputLang === "id" && (
          <p className="text-xs text-muted-foreground">
            {tr("Fields marked (ID) are saved as the Indonesian translation; leave blank to show the English text. Other fields are shared by both languages.")}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {tab === "topics" || tab === "regions" ? (
          <div className="space-y-2">
            <Label htmlFor="content-name">{tr("Name")}{langTag}</Label>
            <Input
              id="content-name"
              value={tx("name", name, setName).value}
              onChange={(e) => tx("name", name, setName).onChange(e.target.value)}
              placeholder={tx("name", name, setName).placeholder ?? (tab === "topics" ? "Cities" : "Central Java")}
            />
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="content-title">
              {tr("Title")}{langTag}
            </Label>
            <Input
              id="content-title"
              value={tx("title", title, setTitle).value}
              onChange={(e) => tx("title", title, setTitle).onChange(e.target.value)}
              placeholder={tx("title", title, setTitle).placeholder ?? "Pantau Bareng JIIPE"}
            />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="content-slug">
            {tr("Slug")}{" "}
            <span className="text-muted-foreground font-normal">{tr("(optional)")}</span>
          </Label>
          <Input
            id="content-slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="cities"
          />
        </div>
      </div>

      {tab === "topics" && (
        <>
          <div className="space-y-2">
            <Label htmlFor="content-desc">{tr("Description")}{langTag}</Label>
            <Input
              id="content-desc"
              value={tx("description", description, setDescription).value}
              onChange={(e) => tx("description", description, setDescription).onChange(e.target.value)}
              placeholder={tx("description", description, setDescription).placeholder ?? tr("Short focus-area description")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="content-alt">{tr("Image alt text")}{langTag}</Label>
            <Input
              id="content-alt"
              value={tx("alt", alt, setAlt).value}
              onChange={(e) => tx("alt", alt, setAlt).onChange(e.target.value)}
              placeholder={tx("alt", alt, setAlt).placeholder ?? tr("Accessibility description of the tile image")}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="content-color">{tr("Color")}</Label>
              <Input
                id="content-color"
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content-order">{tr("Sort order")}</Label>
              <Input
                id="content-order"
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
              />
            </div>
          </div>
          <ImageField
            id="content-image"
            label={tr("Image")}
            value={image}
            onChange={setImage}
          />
          <div className="space-y-2">
            <Label htmlFor="content-display">{tr("Display")}</Label>
            <select
              id="content-display"
              value={display}
              onChange={(e) => setDisplay(e.target.value as TopicDisplay)}
              className="flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              {TOPIC_DISPLAYS.map((d) => (
                <option key={d} value={d}>
                  {tr(d)}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              {tr("tile = image card on the landing grid, link = Other Topics row, hidden = reference/tag only.")}
            </p>
          </div>
        </>
      )}

      {tab === "initiatives" && (
        <>
          <div className="space-y-2">
            <Label htmlFor="content-tagline">{tr("Tagline")}{langTag}</Label>
            <textarea
              id="content-tagline"
              value={tx("tagline", tagline, setTagline).value}
              onChange={(e) => tx("tagline", tagline, setTagline).onChange(e.target.value)}
              placeholder={tx("tagline", tagline, setTagline).placeholder ?? tr("One-line program summary")}
              rows={4}
              className="flex w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="content-url">{tr("Platform URL")}</Label>
            <Input
              id="content-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…"
            />
            <p className="text-xs text-muted-foreground">
              {tr("An external address (https://…) shows the “Launch Platform” button on the landing page.")}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <ImageField
              id="content-init-image"
              label={tr("Image")}
              value={image}
              onChange={setImage}
            />
            <div className="space-y-2">
              <Label htmlFor="content-init-alt">{tr("Image alt text")}{langTag}</Label>
              <Input
                id="content-init-alt"
                value={tx("alt", alt, setAlt).value}
                onChange={(e) => tx("alt", alt, setAlt).onChange(e.target.value)}
                placeholder={tx("alt", alt, setAlt).placeholder ?? tr("Description of the project image")}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="content-init-topic">{tr("Part of (topic)")}</Label>
            <select
              id="content-init-topic"
              value={topicID}
              onChange={(e) => setTopicID(e.target.value)}
              className="flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">— {tr("none")} —</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </>
      )}

      {tab === "resources" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="content-type">{tr("Resource type")}</Label>
              <select
                id="content-type"
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as ResourceType)}
                className="flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {RESOURCE_TYPES.map((rt) => (
                  <option key={rt} value={rt}>
                    {tr(RESOURCE_TYPE_LABELS[rt])}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="content-topic">{tr("Topic")}</Label>
              <select
                id="content-topic"
                value={topicID}
                onChange={(e) => setTopicID(e.target.value)}
                className="flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">— {tr("none")} —</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="content-summary">{tr("Summary")}{langTag}</Label>
            <Input
              id="content-summary"
              value={tx("summary", summary, setSummary).value}
              onChange={(e) => tx("summary", summary, setSummary).onChange(e.target.value)}
              placeholder={tx("summary", summary, setSummary).placeholder ?? tr("Short excerpt")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="content-authors">{tr("Authors")}</Label>
            <Input
              id="content-authors"
              value={authors}
              onChange={(e) => setAuthors(e.target.value)}
              placeholder="N Suprapto, S Sukarmin, N Wakhidah"
            />
            <p className="text-xs text-muted-foreground">
              {tr("Separate authors with commas (shown on the /research page).")}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="content-journal">{tr("Journal / Publisher")}</Label>
              <Input
                id="content-journal"
                value={journal}
                onChange={(e) => setJournal(e.target.value)}
                placeholder="International journal of evaluation and research in education"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content-doi">DOI</Label>
              <Input
                id="content-doi"
                value={doi}
                onChange={(e) => setDoi(e.target.value)}
                placeholder="10.11591/ijere.v10i4.22062"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="content-source-url">{tr("Article URL")}</Label>
            <Input
              id="content-source-url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://ijere.iaescore.com/index.php/IJERE/article/view/22062"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="content-citations">{tr("Citations")}</Label>
              <Input
                id="content-citations"
                type="number"
                min={0}
                value={citations}
                onChange={(e) => setCitations(e.target.value)}
                placeholder="93"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content-versions">{tr("Versions")}</Label>
              <Input
                id="content-versions"
                type="number"
                min={0}
                value={versionsCount}
                onChange={(e) => setVersionsCount(e.target.value)}
                placeholder="4"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content-date">{tr("Published date")}</Label>
              <Input
                id="content-date"
                type="date"
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 rounded border"
              />
              {tr("Featured resource")}
            </label>
          </div>
        </>
      )}

      <p className="text-xs text-muted-foreground">
        {primary.trim()
          ? tr("This will be saved as “{name}”.", { name: primary.trim() })
          : tr("Please fill in the required field (in English).")}
      </p>
    </ModalShell>
  )
}
