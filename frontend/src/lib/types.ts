// Shared TypeScript types mirroring the backend models.User / Role /
// Permission shapes. Kept hand-maintained (no zod/codegen) to match
// the master template's portable, zero-bundler-magic philosophy.

export interface Permission {
  id: number
  key: string
  name: string
  created_at: string
}

export interface Role {
  id: number
  name: string
  description: string
  permissions: Permission[]
  created_at: string
  updated_at: string
}

export interface User {
  id: number
  name: string
  email: string
  is_active: boolean
  roles: Role[]
  created_at: string
  updated_at: string
}

export interface AuthResponse {
  token: string
  user: User
}

// ─── Content catalog ─────────────────────────────────────────────────────────
// Mirrors backend/internal/models/content.go (Topic / Initiative / Resource /
// Region) plus the dashboard summary payload.

// Per-language overrides of translatable text fields, e.g.
// { id: { title: "…", tagline: "…" } }. Base fields are English.
export type Translations = Record<string, Record<string, string>>

export type TopicDisplay = "tile" | "link" | "hidden"

export interface Topic {
  id: number
  name: string
  slug: string
  description: string
  color: string
  image: string
  alt: string
  display: TopicDisplay
  sort_order: number
  translations?: Translations | null
  created_at: string
  updated_at: string
}

export interface Initiative {
  id: number
  title: string
  slug: string
  tagline: string
  url: string
  image: string
  alt: string
  topic_id: number | null
  topic?: Topic | null
  translations?: Translations | null
  created_at: string
  updated_at: string
}

export type ResourceType = "insights" | "research" | "technical_perspectives"

export interface Resource {
  id: number
  title: string
  slug: string
  resource_type: ResourceType
  summary: string
  featured: boolean
  published_date: string | null
  // Scholar metadata (artikel research; kosong untuk konten non-jurnal).
  authors: string
  journal: string
  doi: string
  source_url: string
  citations: number
  versions_count: number
  translations?: Translations | null
  topic_id: number | null
  topic?: Topic | null
  created_at: string
  updated_at: string
}

export interface Region {
  id: number
  name: string
  slug: string
  translations?: Translations | null
  created_at: string
  updated_at: string
}

// ─── Public site bundle (GET /api/site) ─────────────────────────────────────
// The landing page renders entirely from this payload: content catalog rows
// plus the site_settings key/value store (JSON documents, shapes defined by
// the frontend consumer). Mirrors backend SiteBundle + bootstrapSettings.

export interface NavLinkItem {
  label: string
  href: string
  button?: boolean
  cookie?: boolean
}

export interface SiteCopy {
  name: string
  fullName: string
  tagline: string
  heroIntro: string
  heroTitleStart: string
  heroTitleLink: string
  heroTitleEnd: string
  heroImage: string
  heroImageAlt: string
  copyright: string
}

export interface GlobalReachCopy {
  title: string
  intro: string
  mapImage: string
  mapAlt: string
}

export interface HowYouCanHelpCopy {
  title: string
  description: string
  cta: string
  ctaHref: string
  secondary: string
  secondaryHref: string
}

export interface StayInformedCopy {
  title: string
  submit: string
  // Satu kalimat tentang isi newsletter (opsional).
  description?: string
}

export interface FooterData {
  main: NavLinkItem[]
  ourWork: NavLinkItem
  regions: NavLinkItem[]
  topics: NavLinkItem[]
  centers: NavLinkItem[]
  offices: NavLinkItem[]
  additional: NavLinkItem[]
  // Mitra & donor: strip logo di landing + footer. logo kosong = nama teks.
  partners?: PartnerItem[]
  // Kontak kantor; field kosong disembunyikan.
  contact?: ContactInfo
  // Media sosial, mis. {label: "Instagram", href: "https://…"}.
  social?: NavLinkItem[]
}

export interface PartnerItem {
  label: string
  href?: string
  logo?: string
}

export interface ContactInfo {
  address?: string
  email?: string
  phone?: string
}

export interface SiteSettings {
  site: SiteCopy
  "nav.primary": NavLinkItem[]
  "nav.secondary": NavLinkItem[]
  "nav.donate": NavLinkItem
  "nav.quick": NavLinkItem[]
  "nav.filter_topics": NavLinkItem[]
  "home.hero_insights": { url: string }[]
  "home.what_we_do": string
  "home.projects_intro": string
  "home.global_reach": GlobalReachCopy
  "home.how_you_can_help": HowYouCanHelpCopy
  "home.stay_informed": StayInformedCopy
  footer: FooterData
}

export interface SiteBundle {
  settings: SiteSettings
  topics: Topic[]
  initiatives: Initiative[]
  resources: Resource[]
  regions: Region[]
}

// ─── Media (uploaded images stored under backend/uploads, git-ignored) ──────

export interface MediaUploadResponse {
  filename: string
  url: string
  content_type: string
  size: number
}

// ─── Dashboard summary ───────────────────────────────────────────────────────

export interface DashboardActivityItem {
  kind: "user" | "resource"
  title: string
  subtitle: string
  created_at: string
}

export interface DashboardSummary {
  users: { total: number; active: number; inactive: number }
  roles: { total: number }
  permissions: { total: number }
  topics: { total: number }
  initiatives: { total: number }
  resources: {
    total: number
    featured: number
    by_type: Partial<Record<ResourceType, number>>
  }
  regions: { total: number }
  visits: { total: number; today: number }
  recent_users: User[]
  recent_resources: Resource[]
  recent_activity: DashboardActivityItem[]
  generated_at: string
}

export interface ApiErrorBody {
  error?: string
  message?: string
}

// Default permission catalog mirror — kept in sync with backend
// `defaultPermissionCatalog`. Used by the role-builder matrix UI to
// render grouped, sensible defaults even when the API is briefly
// unreachable.
export interface PermissionGroup {
  label: string
  prefix: string
}

export const PERMISSION_GROUPS: PermissionGroup[] = [
  { label: "Dashboard", prefix: "dashboard" },
  { label: "Users", prefix: "users" },
  { label: "Roles & Permissions", prefix: "roles" },
  { label: "Content", prefix: "content" },
  { label: "Analytics", prefix: "analytics" },
  { label: "Settings", prefix: "settings" },
]
