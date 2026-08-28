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
  { label: "Analytics", prefix: "analytics" },
  { label: "Settings", prefix: "settings" },
]
