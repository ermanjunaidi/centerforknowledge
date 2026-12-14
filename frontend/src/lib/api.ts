// Network layer for the master template.
//   - Single apiRequest<T> wrapper injects Authorization header and
//     normalises error shapes from any backend handler in the project.
//   - Domain helpers (usersApi / rolesApi / permissionsApi) group the
//     actual HTTP paths so mutation kinds live close together.

import type {
  AuthResponse,
  ApiErrorBody,
  DashboardSummary,
  Initiative,
  MediaUploadResponse,
  Permission,
  Region,
  Resource,
  Role,
  SiteBundle,
  Topic,
  User,
} from "./types"

// Use empty string in dev (Vite proxy handles /api), full URL in production
const API_URL = import.meta.env.VITE_API_URL ?? ""

const TOKEN_KEY = "auth_token"
const USER_KEY = "auth_user"

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export const userStore = {
  get: (): User | null => {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    try {
      return JSON.parse(raw) as User
    } catch {
      return null
    }
  },
  set: (user: User) => localStorage.setItem(USER_KEY, JSON.stringify(user)),
  clear: () => localStorage.removeItem(USER_KEY),
}

export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
    this.name = "ApiError"
  }
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  }
  const token = tokenStore.get()
  if (token) {
    headers["Authorization"] = `Bearer ${token}`
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  })

  const text = await res.text()
  let data: T | ApiErrorBody | null = null
  let jsonParsed = false
  if (text) {
    try {
      data = JSON.parse(text) as T | ApiErrorBody
      jsonParsed = true
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    const errBody = data as ApiErrorBody | null
    throw new ApiError(
      errBody?.error || errBody?.message || text || `Request failed (${res.status})`,
      res.status,
    )
  }

  const contentType = res.headers.get("content-type") || ""
  if (contentType.includes("text/html") || !jsonParsed) {
    throw new ApiError("Invalid response from server (non-JSON)", res.status)
  }

  if (!data) {
    throw new ApiError("Response body is empty", res.status)
  }
  return data as T
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (name: string, email: string, password: string) =>
    apiRequest<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),
  me: () => apiRequest<User>("/api/auth/me"),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ message: string }>("/api/auth/change-password", {
      method: "POST",
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
      }),
    }),
}

// ─── Media (image uploads, stored as blobs in the database) ─────────────────
// upload() cannot ride apiRequest: that helper forces Content-Type
// application/json, which would break the multipart boundary. fetch sets
// the correct `multipart/form-data; boundary=…` only when the header is
// absent, so we build the request here with just the Authorization header.
export const mediaApi = {
  upload: async (file: File): Promise<MediaUploadResponse> => {
    const form = new FormData()
    form.append("file", file)
    const headers: Record<string, string> = {}
    const token = tokenStore.get()
    if (token) headers["Authorization"] = `Bearer ${token}`

    const res = await fetch(`${API_URL}/api/media`, {
      method: "POST",
      headers,
      body: form,
    })
    const text = await res.text()
    let data: MediaUploadResponse | ApiErrorBody | null = null
    if (text) {
      try {
        data = JSON.parse(text)
      } catch {
        data = null
      }
    }
    if (!res.ok) {
      const errBody = data as ApiErrorBody | null
      throw new ApiError(
        errBody?.error || errBody?.message || text || `Upload failed (${res.status})`,
        res.status,
      )
    }
    return data as MediaUploadResponse
  },
}

// ─── Users ────────────────────────────────────────────────────────────────────
export interface ListUsersResponse {
  users: User[]
}

export interface UpdateUserPayload {
  name?: string
  email?: string
  password?: string
  is_active?: boolean
  role_ids?: number[]
}

export const usersApi = {
  list: () => apiRequest<ListUsersResponse>("/api/users"),
  get: (id: number) => apiRequest<User>(`/api/users/${id}`),
  update: (id: number, payload: UpdateUserPayload) =>
    apiRequest<User>(`/api/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    apiRequest<{ deleted: number }>(`/api/users/${id}`, {
      method: "DELETE",
    }),
}

// ─── Roles ────────────────────────────────────────────────────────────────────
export interface ListRolesResponse {
  roles: Role[]
}

export interface CreateRolePayload {
  name: string
  description: string
  permission_ids: number[]
}

export interface UpdateRolePayload {
  name?: string
  description?: string
  // null leaves existing perms untouched; empty array strips all.
  permission_ids?: number[] | null
}

export const rolesApi = {
  list: () => apiRequest<ListRolesResponse>("/api/roles"),
  create: (payload: CreateRolePayload) =>
    apiRequest<Role>("/api/roles", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: UpdateRolePayload) =>
    apiRequest<Role>(`/api/roles/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    apiRequest<{ deleted: number }>(`/api/roles/${id}`, {
      method: "DELETE",
    }),
}

// ─── Public site bundle (landing page content from the database) ────────────
export const siteApi = {
  // lang "en" (default) = base content; other languages overlay translations.
  get: (lang: string = "en") =>
    apiRequest<SiteBundle>(lang === "en" ? "/api/site" : `/api/site?lang=${encodeURIComponent(lang)}`),
  // Form "Stay Informed" di footer landing.
  subscribe: (email: string, lang: string) =>
    apiRequest<{ ok: boolean }>("/api/newsletter", {
      method: "POST",
      body: JSON.stringify({ email, lang }),
    }),
}

// ─── Site settings (admin editor for site_settings JSON documents) ──────────
export interface ListSettingsResponse {
  settings: Record<string, unknown>
}

export const settingsApi = {
  list: () => apiRequest<ListSettingsResponse>("/api/settings"),
  update: (key: string, value: unknown) =>
    // "@" stays literal: "<key>@id" is the Indonesian translation key.
    apiRequest<{ key: string; value: unknown }>(`/api/settings/${encodeURIComponent(key).replace(/%40/g, "@")}`, {
      method: "PUT",
      body: JSON.stringify(value),
    }),
}

// ─── Dashboard ─────────────────────────────────────────────────────────────────
export interface DashboardSummaryResponse {
  summary: DashboardSummary
}

export const dashboardApi = {
  summary: () => apiRequest<DashboardSummaryResponse>("/api/dashboard/summary"),
}

// ─── Content catalog ──────────────────────────────────────────────────────────
export interface ListTopicsResponse {
  topics: Topic[]
}
export interface ListInitiativesResponse {
  initiatives: Initiative[]
}
export interface ListResourcesResponse {
  resources: Resource[]
}
export interface ListRegionsResponse {
  regions: Region[]
}

export const topicsApi = {
  list: () => apiRequest<ListTopicsResponse>("/api/content/topics"),
  create: (payload: Partial<Topic>) =>
    apiRequest<Topic>("/api/content/topics", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Partial<Topic>) =>
    apiRequest<Topic>(`/api/content/topics/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    apiRequest<{ deleted: number }>(`/api/content/topics/${id}`, {
      method: "DELETE",
    }),
}

export const initiativesApi = {
  list: () => apiRequest<ListInitiativesResponse>("/api/content/initiatives"),
  create: (payload: Partial<Initiative>) =>
    apiRequest<Initiative>("/api/content/initiatives", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Partial<Initiative>) =>
    apiRequest<Initiative>(`/api/content/initiatives/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    apiRequest<{ deleted: number }>(`/api/content/initiatives/${id}`, {
      method: "DELETE",
    }),
}

export const resourcesApi = {
  list: () => apiRequest<ListResourcesResponse>("/api/content/resources"),
  create: (payload: Partial<Resource>) =>
    apiRequest<Resource>("/api/content/resources", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Partial<Resource>) =>
    apiRequest<Resource>(`/api/content/resources/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    apiRequest<{ deleted: number }>(`/api/content/resources/${id}`, {
      method: "DELETE",
    }),
}

export const regionsApi = {
  list: () => apiRequest<ListRegionsResponse>("/api/content/regions"),
  create: (payload: Partial<Region>) =>
    apiRequest<Region>("/api/content/regions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id: number, payload: Partial<Region>) =>
    apiRequest<Region>(`/api/content/regions/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    apiRequest<{ deleted: number }>(`/api/content/regions/${id}`, {
      method: "DELETE",
    }),
}

// ─── Permissions (catalog for role-builder) ───────────────────────────────────
export interface ListPermissionsResponse {
  permissions: Permission[]
}

export const permissionsApi = {
  list: () => apiRequest<ListPermissionsResponse>("/api/permissions"),
}

// ─── Anonymous visit counter (privacy-respecting: no PII stored) ────────────
export const visitApi = {
  record: () =>
    fetch(`${import.meta.env.VITE_API_URL ?? ""}/api/visit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: window.location.pathname }),
    }).catch(() => undefined),
}
