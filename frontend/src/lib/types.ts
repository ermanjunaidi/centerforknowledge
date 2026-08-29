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

export interface Topic {
  id: number
  name: string
  slug: string
  description: string
  color: string
  image: string
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Initiative {
  id: number
  title: string
  slug: string
  tagline: string
  url: string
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
  topic_id: number | null
  topic?: Topic | null
  created_at: string
  updated_at: string
}

export interface Region {
  id: number
  name: string
  slug: string
  created_at: string
  updated_at: string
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
