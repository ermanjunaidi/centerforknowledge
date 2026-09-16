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
import { useAuth } from "@/context/AuthContext"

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

  const [form, setForm] = useState<FormState | null>(null)
  const [confirm, setConfirm] = useState<FormState | null>(null)

  const loadAll = useCallback(async () => {
    if (!canView) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [t, i, r, rg] = await Promise.all([
        topicsApi.list(),
        initiativesApi.list(),
        resourcesApi.list(),
        regionsApi.list(),
      ])
      setTopics(t.topics ?? [])
      setInitiatives(i.initiatives ?? [])
      setResources(r.resources ?? [])
      setRegions(rg.regions ?? [])
    } catch (e) {
      setError(
        e instanceof ApiError
          ? `${e.message} (HTTP ${e.status})`
          : "Failed to load content",
      )
    } finally {
      setLoading(false)
    }
  }, [canView])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const handleSaved = async () => {
    setForm(null)
    await loadAll()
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
      await loadAll()
    }
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Content</h1>
          <p className="text-muted-foreground text-sm mt-1">
            You don&apos;t have permission to manage content.
          </p>
        </div>
      </div>
    )
  }

  const tabs: { key: ContentTab; label: string; count: number }[] = [
    { key: "topics", label: "Topics", count: topics.length },
    { key: "initiatives", label: "Initiatives", count: initiatives.length },
    { key: "resources", label: "Resources", count: resources.length },
    { key: "regions", label: "Regions", count: regions.length },
  ]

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

  const current = list(tab)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Content</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage the topics, initiatives, resources and regions shown on the
            public website.
          </p>
        </div>
        {canWrite && (
          <Button onClick={() => setForm({ tab, mode: "create", item: null })}>
            <Plus className="mr-2 h-4 w-4" />
            New {tab.slice(0, -1)}
          </Button>
        )}
      </div>

      <div className="inline-flex flex-wrap rounded-lg border bg-muted/30 p-1 gap-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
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
          {error}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base capitalize">{tab}</CardTitle>
            <CardDescription>
              {tab === "topics" && "Focus areas shown on the landing page (tile / link / hidden)."}
              {tab === "initiatives" && "Programs and coalitions."}
              {tab === "resources" &&
                "Articles: insights, research, technical perspectives."}
              {tab === "regions" && "Regional offices."}
            </CardDescription>
          </div>
          <div className="relative w-full shrink-0 sm:w-56">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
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
              No {tab} found.
            </p>
          ) : (
            <ContentTable
              tab={tab}
              items={current}
              canWrite={canWrite}
              canDelete={canDelete}
              onEdit={(item) =>
                setForm({ tab, mode: "edit", item })
              }
              onDelete={(item) =>
                setConfirm({ tab, mode: "edit", item })
              }
            />
          )}
        </CardContent>
      </Card>

      {!canWrite && (
        <p className="text-xs text-muted-foreground">
          You can view content but cannot create or edit it.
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
        title={`Delete ${confirm?.tab.slice(0, -1) ?? "item"}`}
        description={
          <>
            Are you sure you want to delete{" "}
            <span className="font-medium">
              {confirm?.tab === "resources"
                ? (confirm?.item as Resource | null)?.title
                : (confirm?.item as { name?: string; title?: string } | null)
                    ?.name ??
                  (confirm?.item as { name?: string; title?: string } | null)
                    ?.title}
            </span>
            ? This cannot be undone.
          </>
        }
        confirmLabel="Delete"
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
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          {tab === "topics" && <TableHead>Slug</TableHead>}
          {tab === "topics" && <TableHead>Display</TableHead>}
          {tab === "topics" && <TableHead>Color</TableHead>}
          {tab === "initiatives" && <TableHead>Slug</TableHead>}
          {tab === "initiatives" && <TableHead>Part of</TableHead>}
          {tab === "resources" && <TableHead>Type</TableHead>}
          {tab === "resources" && <TableHead>Topic</TableHead>}
          {tab === "resources" && <TableHead>Featured</TableHead>}
          {tab === "regions" && <TableHead>Slug</TableHead>}
          {(canWrite || canDelete) && (
            <TableHead className="text-right">Actions</TableHead>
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
                  <Badge variant="secondary">{(item as Topic).display}</Badge>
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
                    {(item as Resource).resource_type}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {(item as Resource).topic?.name ?? "—"}
                </TableCell>
                <TableCell>
                  {(item as Resource).featured ? (
                    <Badge>Featured</Badge>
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
                      aria-label="Edit"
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
                      aria-label="Delete"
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
  const [name, setName] = useState("")
  const [title, setTitle] = useState("")
  const [slug, setSlug] = useState("")
  const [description, setDescription] = useState("")
  const [tagline, setTagline] = useState("")
  const [url, setUrl] = useState("")
  const [color, setColor] = useState("#0094f0")
  const [image, setImage] = useState("")
  const [alt, setAlt] = useState("")
  const [display, setDisplay] = useState<TopicDisplay>("tile")
  const [sortOrder, setSortOrder] = useState(0)
  const [resourceType, setResourceType] = useState<ResourceType>("insights")
  const [summary, setSummary] = useState("")
  const [featured, setFeatured] = useState(false)
  const [publishedDate, setPublishedDate] = useState("")
  const [topicID, setTopicID] = useState<string>("")
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!item) return
    const t = item as Topic
    const i = item as Initiative
    const r = item as Resource
    setName(t.name ?? "")
    setTitle(i.title ?? "")
    setSlug(item.slug)
    setDescription(t.description ?? "")
    setTagline(i.tagline ?? "")
    setUrl(i.url ?? "")
    setColor(t.color ?? "#0094f0")
    setImage(t.image ?? "")
    setAlt((item as Topic & Initiative).alt ?? "")
    setDisplay((item as Topic).display ?? "tile")
    setSortOrder(t.sort_order ?? 0)
    setResourceType(r.resource_type ?? "insights")
    setSummary(r.summary ?? "")
    setFeatured(r.featured ?? false)
    setPublishedDate(fmtDate(r.published_date))
    setTopicID(r.topic_id != null ? String(r.topic_id) : "")
  }, [item])

  const entityLabel = tab.slice(0, -1)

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
            topic_id: topicID ? Number(topicID) : 0,
          }
          if (mode === "create") await resourcesApi.create(payload)
          else if (item) await resourcesApi.update(item.id, payload)
          break
        }
        case "regions": {
          const payload = { name: name.trim(), slug: finalSlug ?? undefined }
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
          : "Save failed",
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
      title={`${mode === "create" ? "Create" : "Edit"} ${entityLabel}`}
      description={
        mode === "create"
          ? `Add a new ${entityLabel}. Leave the slug blank to auto-generate it.`
          : `Update ${entityLabel} details.`
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : mode === "create" ? (
              "Create"
            ) : (
              "Save"
            )}
          </Button>
        </>
      }
    >
      {formError && (
        <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {formError}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {tab === "topics" || tab === "regions" ? (
          <div className="space-y-2">
            <Label htmlFor="content-name">Name</Label>
            <Input
              id="content-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={tab === "topics" ? "Cities" : "Africa"}
            />
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="content-title">
              {tab === "resources" ? "Title" : "Title"}
            </Label>
            <Input
              id="content-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Global Nature Watch"
            />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="content-slug">
            Slug{" "}
            <span className="text-muted-foreground font-normal">(optional)</span>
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
            <Label htmlFor="content-desc">Description</Label>
            <Input
              id="content-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short focus-area description"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="content-alt">Image alt text</Label>
            <Input
              id="content-alt"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              placeholder="Accessibility description of the tile image"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="content-color">Color</Label>
              <Input
                id="content-color"
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
            <div className="space-y-2 sm:col-span-1">
              <Label htmlFor="content-image">Image path</Label>
              <Input
                id="content-image"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="/wri/topic-cities.jpg"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content-order">Sort order</Label>
              <Input
                id="content-order"
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="content-display">Display</Label>
            <select
              id="content-display"
              value={display}
              onChange={(e) => setDisplay(e.target.value as TopicDisplay)}
              className="flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              {TOPIC_DISPLAYS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              tile = image card on the landing grid, link = Other Topics row,
              hidden = reference/tag only.
            </p>
          </div>
        </>
      )}

      {tab === "initiatives" && (
        <>
          <div className="space-y-2">
            <Label htmlFor="content-tagline">Tagline</Label>
            <textarea
              id="content-tagline"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="One-line program summary"
              rows={4}
              className="flex w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="content-url">URL</Label>
            <Input
              id="content-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="/initiatives/global-nature-watch"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="content-init-image">Image path</Label>
              <Input
                id="content-init-image"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="/wri/project-raga.jpg"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content-init-alt">Image alt text</Label>
              <Input
                id="content-init-alt"
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                placeholder="Description of the project image"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="content-init-topic">Part of (topic)</Label>
            <select
              id="content-init-topic"
              value={topicID}
              onChange={(e) => setTopicID(e.target.value)}
              className="flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">— none —</option>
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
              <Label htmlFor="content-type">Resource type</Label>
              <select
                id="content-type"
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as ResourceType)}
                className="flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {RESOURCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="content-topic">Topic</Label>
              <select
                id="content-topic"
                value={topicID}
                onChange={(e) => setTopicID(e.target.value)}
                className="flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">— none —</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="content-summary">Summary</Label>
            <Input
              id="content-summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Short excerpt"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="content-date">Published date</Label>
              <Input
                id="content-date"
                type="date"
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
              />
            </div>
            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="h-4 w-4 rounded border"
                />
                Featured resource
              </label>
            </div>
          </div>
        </>
      )}

      <p className="text-xs text-muted-foreground">
        {primary.trim()
          ? `This will be saved as "${primary.trim()}".`
          : "Please fill in the required field."}
      </p>
    </ModalShell>
  )
}
