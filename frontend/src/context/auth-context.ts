// Auth context + consumer hook live here, separate from the AuthProvider
// component in AuthContext.tsx. React Fast Refresh only works for modules
// that exclusively export components, so keeping the context object and the
// useAuth hook in this component-free module lets the provider hot-reload
// cleanly (react-refresh/only-export-components).

import { createContext, useContext } from "react"

import type { User } from "@/lib/types"

export interface AuthContextType {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isAdmin: boolean
  /** True while the initial /me probe is in flight. */
  hydrating: boolean
  /** True once a hydrate probe has finished (regardless of result). */
  hydrated: boolean
  /** Keeps the user record fresh — call after any admin mutation. */
  refresh: () => Promise<void>
  hasPermission: (key: string) => boolean
  hasRole: (name: string) => boolean
  setSession: (token: string, user: User) => void
  clearSession: () => void
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
