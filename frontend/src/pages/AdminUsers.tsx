// AdminUsers is a dual-tab page that hosts user CRUD AND roles/permissions
// management in a single route, per the user's "gabung di AdminUsers saja"
// preference. A shadcn Tabs component is not installed in this template,
// so we render a manual segmented control and swap the body content state.

import { useCallback, useEffect, useState } from "react"
import { Loader2 } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import UsersTable from "@/components/UsersTable"
import { RolesTable } from "@/components/RolesTable"
import { ApiError, rolesApi, permissionsApi, usersApi } from "@/lib/api"
import type { Permission, Role, User } from "@/lib/types"
import { useAuth } from "@/context/auth-context"
import { useI18n } from "@/i18n/i18n-context"

type Tab = "users" | "roles"

export default function AdminUsers() {
  const { hasPermission } = useAuth()
  const { t } = useI18n()
  const canViewUsers = hasPermission("users:read")
  const canWriteUsers = hasPermission("users:write")
  const canViewRoles = hasPermission("roles:read")
  const canWriteRoles = hasPermission("roles:write")

  const [tab, setTab] = useState<Tab>(canViewRoles ? "roles" : "users")
  // Re-derive tab when permissions resolve asynchronously so a non-admin
  // who landed here first does not get stuck on a hidden tab. Adjusting
  // state during render (rather than in an effect) is the React-endorsed
  // pattern for "reset state when a prop changes" and avoids the extra
  // render pass react-hooks/set-state-in-effect warns about.
  const [prevCanViewRoles, setPrevCanViewRoles] = useState(canViewRoles)
  if (canViewRoles !== prevCanViewRoles) {
    setPrevCanViewRoles(canViewRoles)
    if (!canViewRoles && tab === "roles") setTab("users")
  }

  // Both fetch effects own their request (inline async IIFE) so no setState
  // runs synchronously during the effect (react-hooks/set-state-in-effect).
  // A single nonce re-runs them for manual refreshes after a mutation.
  const [reloadNonce, setReloadNonce] = useState(0)

  // Users
  const [users, setUsers] = useState<User[]>([])
  const [userErr, setUserErr] = useState<string | null>(null)
  const [userLoading, setUserLoading] = useState(canViewUsers)
  useEffect(() => {
    if (!canViewUsers) return
    let cancelled = false
    void (async () => {
      try {
        const resp = await usersApi.list()
        if (cancelled) return
        setUsers(resp.users ?? [])
        setUserErr(null)
      } catch (e) {
        if (cancelled) return
        setUserErr(
          e instanceof ApiError
            ? `${e.message} (HTTP ${e.status})`
            : t("Load failed"),
        )
      } finally {
        if (!cancelled) setUserLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [canViewUsers, reloadNonce, t])

  // Roles
  const [roles, setRoles] = useState<Role[]>([])
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [roleErr, setRoleErr] = useState<string | null>(null)
  const [roleLoading, setRoleLoading] = useState(canViewRoles)
  useEffect(() => {
    if (!canViewRoles) return
    let cancelled = false
    void (async () => {
      try {
        const [r, p] = await Promise.all([
          rolesApi.list(),
          permissionsApi.list(),
        ])
        if (cancelled) return
        setRoles(r.roles ?? [])
        setPermissions(p.permissions ?? [])
        setRoleErr(null)
      } catch (e) {
        if (cancelled) return
        setRoleErr(
          e instanceof ApiError
            ? `${e.message} (HTTP ${e.status})`
            : t("Load failed"),
        )
      } finally {
        if (!cancelled) setRoleLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [canViewRoles, reloadNonce, t])

  const reload = useCallback(() => {
    setUserLoading(true)
    setUserErr(null)
    setRoleLoading(true)
    setRoleErr(null)
    setReloadNonce((n) => n + 1)
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("Access control")}</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {t("Manage users and the roles + permissions they hold.")}
        </p>
      </div>

      <div className="inline-flex rounded-lg border bg-muted/30 p-1 gap-1">
        {canViewUsers && (
          <TabButton active={tab === "users"} onClick={() => setTab("users")}>
            {t("Users")}
            <CountBadge loading={userLoading} value={users.length} />
          </TabButton>
        )}
        {canViewRoles && (
          <TabButton active={tab === "roles"} onClick={() => setTab("roles")}>
            {t("Roles")}
            <CountBadge loading={roleLoading} value={roles.length} />
          </TabButton>
        )}
      </div>

      {tab === "users" && canViewUsers && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("Users")}</CardTitle>
            <CardDescription>
              {t("All accounts on this platform. Edit name, status, or roles; only administrators can delete accounts.")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {userErr && (
              <div className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {userErr}
              </div>
            )}
            <UsersTable
              roles={roles}
              onChanged={() => {
                reload()
              }}
            />
          </CardContent>
        </Card>
      )}

      {tab === "roles" && canViewRoles && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("Roles & permissions")}</CardTitle>
            <CardDescription>
              {t("Roles group permissions. Users receive the union of all permissions from every role assigned to them.")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {roleErr && (
              <div className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {roleErr}
              </div>
            )}
            <RolesTable
              roles={roles}
              permissions={permissions}
              loading={roleLoading}
              canWrite={canWriteRoles}
              onChanged={reload}
            />
          </CardContent>
        </Card>
      )}

      {/* Hide creation affordances when caller lacks write permissions */}
      {!canWriteUsers && tab === "users" && (
        <p className="text-xs text-muted-foreground">
          {t("You can view users but cannot create or edit them.")}
        </p>
      )}
      {!canWriteRoles && tab === "roles" && (
        <p className="text-xs text-muted-foreground">
          {t("You can view roles but cannot create or edit them.")}
        </p>
      )}
    </div>
  )
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "bg-background shadow-sm text-foreground"
          : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  )
}

function CountBadge({
  loading,
  value,
}: {
  loading: boolean
  value: number
}) {
  if (loading) {
    return <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
  }
  return (
    <span
      className={`ml-1 inline-flex min-w-5 justify-center rounded-full px-1.5 text-[10px] font-semibold ${
        value > 0
          ? "bg-primary/10 text-primary"
          : "bg-muted-foreground/10 text-muted-foreground"
      }`}
    >
      {value}
    </span>
  )
}
