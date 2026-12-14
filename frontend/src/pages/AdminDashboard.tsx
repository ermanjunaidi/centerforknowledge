import { useCallback, useEffect, useState } from "react"
import {
  Users,
  ShieldCheck,
  FileText,
  Layers,
  Loader2,
  RefreshCw,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ApiError, dashboardApi } from "@/lib/api"
import type { DashboardSummary } from "@/lib/types"
import { useAuth } from "@/context/auth-context"
import { useI18n } from "@/i18n/i18n-context"
import type { TranslateVars } from "@/i18n/i18n-context"

function fmtRelative(input: string, t: (text: string, vars?: TranslateVars) => string): string {
  try {
    const d = new Date(input)
    if (Number.isNaN(d.valueOf())) return input
    const diff = Date.now() - d.valueOf()
    const mins = Math.floor(diff / 60_000)
    if (mins < 1) return t("just now")
    if (mins < 60) return t("{n}m ago", { n: mins })
    const hours = Math.floor(mins / 60)
    if (hours < 24) return t("{n}h ago", { n: hours })
    const days = Math.floor(hours / 24)
    return t("{n}d ago", { n: days })
  } catch {
    return input
  }
}

export default function AdminDashboard() {
  const { hasPermission } = useAuth()
  const { t } = useI18n()
  const canView = hasPermission("dashboard:read")

  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(canView)

  // The effect owns the fetch (inline async IIFE) so no setState runs
  // synchronously during the effect (react-hooks/set-state-in-effect). The
  // initial `loading` state already reflects `canView`, so the no-permission
  // case needs no state writes at all. Refresh bumps a nonce to re-run it.
  const [reloadNonce, setReloadNonce] = useState(0)

  useEffect(() => {
    if (!canView) return
    let cancelled = false
    void (async () => {
      try {
        const resp = await dashboardApi.summary()
        if (cancelled) return
        setSummary(resp.summary)
        setError(null)
      } catch (e) {
        if (cancelled) return
        setError(
          e instanceof ApiError
            ? `${e.message} (HTTP ${e.status})`
            : t("Failed to load dashboard data"),
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [canView, reloadNonce, t])

  // Event-scope refresh: showing the spinner is fine here (not an effect).
  const refresh = useCallback(() => {
    setLoading(true)
    setError(null)
    setReloadNonce((n) => n + 1)
  }, [])

  const resourceTypes = summary?.resources?.by_type ?? {}
  const totalContent =
    (summary?.topics?.total ?? 0) +
    (summary?.initiatives?.total ?? 0) +
    (summary?.regions?.total ?? 0)

  const statCards = [
    {
      title: t("Total Users"),
      value: summary ? String(summary.users.total) : "—",
      sub: summary
        ? t("{active} active · {inactive} inactive", { active: summary.users.active, inactive: summary.users.inactive })
        : null,
      icon: Users,
    },
    {
      title: t("Roles & Permissions"),
      value: summary ? String(summary.roles.total) : "—",
      sub: summary ? t("{count} permission keys", { count: summary.permissions.total }) : null,
      icon: ShieldCheck,
    },
    {
      title: t("Resources"),
      value: summary ? String(summary.resources.total) : "—",
      sub: summary ? t("{count} featured", { count: summary.resources.featured }) : null,
      icon: FileText,
    },
    {
      title: t("Content Items"),
      value: summary ? String(totalContent) : "—",
      sub: summary
        ? t("{topics} topics · {initiatives} initiatives · {regions} regions", {
            topics: summary.topics.total,
            initiatives: summary.initiatives.total,
            regions: summary.regions.total,
          })
        : null,
      icon: Layers,
    },
    {
      title: t("Visit Count"),
      value: summary ? String(summary.visits.total) : "—",
      sub: summary ? t("{count} in the last 24 hours", { count: summary.visits.today }) : null,
      icon: Users,
    },
  ]

  if (!canView) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("Dashboard")}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {t("You don't have permission to view the dashboard summary.")}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("Dashboard")}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {t("Live overview of every record in the platform.")}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refresh()}
          disabled={loading}
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          {t("Refresh")}
        </Button>
      </div>

      {error && (
        <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading && !summary && (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      )}

      {!loading && !summary && !error && (
        <p className="text-sm text-muted-foreground py-8 text-center">
          {t("No dashboard data yet.")}
        </p>
      )}

      {summary && (
        <>
          {/* Stats Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((stat) => (
              <Card key={stat.title}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">
                    {stat.title}
                  </CardTitle>
                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <stat.icon className="h-4 w-4 text-primary" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  {stat.sub && (
                    <p className="text-xs text-muted-foreground mt-1">{stat.sub}</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recent Activity */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">{t("Recent Activity")}</CardTitle>
              </CardHeader>
              <CardContent>
                {summary.recent_activity.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {t("No activity recorded yet.")}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {summary.recent_activity.map((item, i) => (
                      <div key={i} className="flex items-start gap-3 text-sm">
                        <div
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            item.kind === "user"
                              ? "bg-primary"
                              : "bg-amber-500"
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="truncate">
                            <span className="font-medium">{item.title}</span>{" "}
                            <span className="text-muted-foreground">
                              {t(item.subtitle)}
                            </span>
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {fmtRelative(item.created_at, t)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Content breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("Content Breakdown")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {[
                    { label: t("Topics"), value: summary.topics.total },
                    { label: t("Initiatives"), value: summary.initiatives.total },
                    { label: t("Resources"), value: summary.resources.total },
                    { label: t("Regions"), value: summary.regions.total },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between text-sm"
                    >
                      <span className="text-muted-foreground">{row.label}</span>
                      <span className="font-semibold">{row.value}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t pt-3">
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    {t("Resources by type")}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(["insights", "research", "technical_perspectives"] as const).map(
                      (type) => (
                        <Badge key={type} variant="secondary">
                          {t(type)}: {resourceTypes[type] ?? 0}
                        </Badge>
                      ),
                    )}
                  </div>
                </div>
                <div className="border-t pt-3">
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    {t("Latest users")}
                  </p>
                  {summary.recent_users.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{t("None yet.")}</p>
                  ) : (
                    <ul className="space-y-1.5 text-sm">
                      {summary.recent_users.map((u) => (
                        <li key={u.id} className="flex justify-between gap-2">
                          <span className="truncate">{u.name}</span>
                          <span className="text-muted-foreground text-xs shrink-0">
                            {fmtRelative(u.created_at, t)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
