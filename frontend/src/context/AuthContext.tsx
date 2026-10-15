import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react"

import { ApiError, authApi, tokenStore, userStore } from "@/lib/api"
import type { User } from "@/lib/types"
import { AuthContext } from "@/context/auth-context"

export function AuthProvider({ children }: { children: ReactNode }) {
  // Seed from localStorage during the initial render so the first paint is
  // already authenticated when a session exists — no effect-driven state
  // writes needed (react-hooks/set-state-in-effect).
  const [user, setUser] = useState<User | null>(() => userStore.get())
  const [token, setToken] = useState<string | null>(() => tokenStore.get())
  // True until the background /me probe settles. When there is no stored
  // session there is nothing to probe, so it starts false.
  const [hydrating, setHydrating] = useState<boolean>(() => !!tokenStore.get())
  const [hydrated, setHydrated] = useState<boolean>(false)

  const setSession = useCallback((t: string, u: User) => {
    setToken(t)
    setUser(u)
    tokenStore.set(t)
    userStore.set(u)
  }, [])

  const clearSession = useCallback(() => {
    setToken(null)
    setUser(null)
    tokenStore.clear()
    userStore.clear()
  }, [])

  // ─── Hydrate from localStorage + /api/auth/me probe ────────────────────────
  // State is already seeded from localStorage above; this effect only
  // reconciles it against the DB so admin-side role/permission mutations made
  // in another tab become visible without a manual re-login. Every state write
  // happens inside the async body (after an await), never synchronously.
  useEffect(() => {
    if (!tokenStore.get()) return

    let cancelled = false
    void (async () => {
      try {
        const fresh = await authApi.me()
        if (cancelled) return
        if (fresh && typeof fresh === "object" && "id" in fresh) {
          const userWithRoles = { ...fresh, roles: fresh.roles ?? [] }
          setUser(userWithRoles)
          userStore.set(userWithRoles)
        } else {
          clearSession()
        }
      } catch (e) {
        if (cancelled) return
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          clearSession()
        }
        // For non-auth errors we keep the cached user — backend may be
        // temporarily down — so the UI remains usable offline-friendly.
      } finally {
        if (!cancelled) {
          setHydrating(false)
          setHydrated(true)
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [clearSession])

  const hasPermission = useCallback(
    (key: string) =>
      user?.roles?.some((r) => r.permissions?.some((p) => p.key === key)) ?? false,
    [user],
  )
  const hasRole = useCallback(
    (name: string) => user?.roles?.some((r) => r.name === name) ?? false,
    [user],
  )

  const login = useCallback(async (email: string, password: string) => {
    const data = await authApi.login(email, password)
    setSession(data.token, data.user)
  }, [setSession])

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const data = await authApi.register(name, email, password)
      setSession(data.token, data.user)
    },
    [setSession],
  )

  const logout = useCallback(() => {
    clearSession()
  }, [clearSession])

  const refresh = useCallback(async () => {
    try {
      const fresh = await authApi.me()
      setUser(fresh)
      userStore.set(fresh)
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        clearSession()
      }
      // Surface as a toast in consumer; here we just swallow 5xx.
    }
  }, [clearSession])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user && !!token,
        // Derived from a real permissions array, not the legacy string.
        // A role called "admin" still maps cleanly because admins hold
        // every seeded permission by default (see bootstrapRBAC).
        isAdmin: user?.roles?.some((r) => r.name === "admin") ?? false,
        hydrating,
        hydrated,
        refresh,
        hasPermission,
        hasRole,
        setSession,
        clearSession,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
