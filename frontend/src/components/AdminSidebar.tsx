import { Link, useLocation, useNavigate } from "react-router"
import { useAuth } from "@/context/auth-context"
import { Button } from "@/components/ui/button"
import {
  LayoutDashboard,
  Users,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Shield,
  BookOpen,
  KeyRound,
} from "lucide-react"
import logocki from "@/assets/ckigroup.svg"
import { cn } from "@/lib/utils"
import { useState } from "react"
import ChangePasswordModal from "./ChangePasswordModal"
import LanguageSwitcher from "./LanguageSwitcher"
import ThemeToggle from "./ThemeToggle"
import { useI18n } from "@/i18n/i18n-context"

interface NavItem {
  icon: typeof LayoutDashboard
  label: string
  href: string
  permission?: string
}

const navItems: NavItem[] = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/admin" },
  // Access-control surface: visible to anyone with at least user listing
  // rights (admins + delegated managers alike).
  { icon: Users, label: "Users & Roles", href: "/admin/users", permission: "users:read" },
  { icon: BookOpen, label: "Content", href: "/admin/content", permission: "content:read" },
  { icon: BarChart3, label: "Analytics", href: "/admin/analytics", permission: "analytics:read" },
  { icon: Shield, label: "Security", href: "/admin/security" },
  { icon: Settings, label: "Settings", href: "/admin/settings", permission: "settings:read" },
]

export default function AdminSidebar() {
  const { pathname } = useLocation()
  const { logout, user, hasPermission } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [showChangePassword, setShowChangePassword] = useState(false)

  const handleLogout = () => {
    logout()
    navigate("/", { replace: true })
  }

  return (
    <aside
      className={cn(
        "flex flex-col border-r bg-card transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center border-b px-4">
        <Link
          to="/"
          className={cn(
            "flex items-center gap-2 font-bold",
            collapsed ? "justify-center" : ""
          )}
        >
          <img src={logocki} alt="CKI logo" className="h-10 w-auto shrink-0" />
          {!collapsed && <span className="text-lg">CKI</span>}
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          if (item.permission && !hasPermission(item.permission)) {
            return null
          }
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
                collapsed && "justify-center px-2"
              )}
              title={collapsed ? t(item.label) : undefined}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{t(item.label)}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Bottom section */}
      <div className="border-t p-3 space-y-2">
        {/* User info */}
        {!collapsed && user && (
          <div className="px-3 py-2">
            <p className="text-sm font-medium truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground truncate">
              {!user.roles || user.roles.length === 0
                ? t("no role")
                : user.roles.map((r) => r.name).join(", ")}
            </p>
            <p className="text-[10px] text-muted-foreground/70 mt-0.5">
              {t("{count} permissions", {
                count: (user.roles ?? []).reduce((sum, r) => sum + (r.permissions?.length ?? 0), 0),
              })}
            </p>
          </div>
        )}

        {/* Bahasa antarmuka admin (juga dipakai halaman publik). */}
        {!collapsed && (
          <div className="flex items-center justify-between px-3">
            <span className="text-xs text-muted-foreground">{t("Language")}</span>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <LanguageSwitcher />
            </div>
          </div>
        )}

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex w-full items-center justify-center rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>

        {/* Change own password — JWT-only action, available to any
            signed-in user regardless of permissions. */}
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-start text-muted-foreground",
            collapsed && "justify-center"
          )}
          onClick={() => setShowChangePassword(true)}
        >
          <KeyRound className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="ml-3">{t("Change password")}</span>}
        </Button>

        {/* Logout */}
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-start text-muted-foreground hover:text-destructive",
            collapsed && "justify-center"
          )}
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="ml-3">{t("Logout")}</span>}
        </Button>
      </div>

      {showChangePassword && (
        <ChangePasswordModal onClose={() => setShowChangePassword(false)} />
      )}
    </aside>
  )
}
