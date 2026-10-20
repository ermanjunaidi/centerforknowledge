// Lightweight modal wrapper using the existing card/button UI primitives.
// shadcn Dialog component is not in the project yet so we keep it
// portable: a fixed-position overlay plus ESC-to-close semantics.

import { useEffect, useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { X, Loader2 } from "lucide-react"

interface ModalShellProps {
  open: boolean
  onClose: () => void
  title: string
  // ReactNode rather than plain string so callers can include inline
  // markup (e.g. <code> for filenames) without dropping to dangerouslySetInnerHTML.
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  // maxWidth defaults to lg; override for tighter forms like ConfirmDialog.
  size?: "sm" | "md" | "lg"
}

export function ModalShell({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "lg",
}: ModalShellProps) {
  const { t } = useI18n()
  // Close on ESC — keyboard ergonomics for power users
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [open, onClose])

  if (!open) return null
  const widths = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-2xl" }
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`flex max-h-[calc(100dvh-2rem)] w-full ${widths[size]} flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <CardHeader className="flex shrink-0 flex-row items-start justify-between gap-2">
            <div>
              <CardTitle>{title}</CardTitle>
              {description && <CardDescription>{description}</CardDescription>}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label={t("Close dialog")}
            >
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="min-h-0 flex-1 overflow-y-auto">
            <div className="space-y-4">{children}</div>
          </CardContent>
          {footer && (
            <div className="flex shrink-0 items-center justify-end gap-2 border-t px-6 py-4">
              {footer}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

// ─── UserModal ────────────────────────────────────────────────────────────────

import { usersApi, authApi, ApiError } from "@/lib/api"
import type { Role, User } from "@/lib/types"
import { useI18n } from "@/i18n/i18n-context"

interface UserModalProps {
  open: boolean
  mode: "create" | "edit"
  initialUser?: User | null
  availableRoles: Role[]
  onClose: () => void
  onSaved: (saved: User) => void
}

export function UserModal({
  open,
  mode,
  initialUser,
  availableRoles,
  onClose,
  onSaved,
}: UserModalProps) {
  const { t } = useI18n()
  const [name, setName] = useState(initialUser?.name ?? "")
  const [email, setEmail] = useState(initialUser?.email ?? "")
  const [password, setPassword] = useState("")
  const [selectedRoleIDs, setSelectedRoleIDs] = useState<number[]>(
    initialUser?.roles?.map((r) => r.id) ?? [],
  )
  const [isActive, setIsActive] = useState(initialUser?.is_active ?? true)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Reset form state every time the modal opens with a different target.
  // Adjusting state during render (rather than in an effect) is the
  // React-endorsed pattern for "reset state when a prop changes" and avoids
  // the extra render pass react-hooks/set-state-in-effect warns about.
  const [prevOpen, setPrevOpen] = useState(open)
  const [prevUser, setPrevUser] = useState(initialUser)
  if (open !== prevOpen || initialUser !== prevUser) {
    setPrevOpen(open)
    setPrevUser(initialUser)
    if (open) {
      setName(initialUser?.name ?? "")
      setEmail(initialUser?.email ?? "")
      setPassword("") // always start empty: blank = no change
      setSelectedRoleIDs(initialUser?.roles?.map((r) => r.id) ?? [])
      setIsActive(initialUser?.is_active ?? true)
      setError(null)
      setSaving(false)
    }
  }

  const toggleRole = (id: number) => {
    setSelectedRoleIDs((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const handleSave = async () => {
    setError(null)
    if (!name.trim() || !email.trim()) {
      setError(t("Name and email are required"))
      return
    }
    if (mode === "create" && !password) {
      setError(t("Password is required for new users"))
      return
    }
    setSaving(true)
    try {
      if (mode === "create") {
        // Use the auth register endpoint to get full password hashing;
        // assign roles in a follow-up update so we can keep the
        // create payload shape minimal.
        const resp = await authApi.register(name.trim(), email.trim(), password)
        // Apply role ids via the admin update endpoint. Calling update
        // without a password keeps the existing bcrypt hash in place.
        if (selectedRoleIDs.length > 0) {
          const updated = await usersApi.update(resp.user.id, {
            role_ids: selectedRoleIDs,
          })
          onSaved(updated)
        } else {
          onSaved(resp.user)
        }
      } else if (initialUser) {
        const payload: Parameters<typeof usersApi.update>[1] = {
          name: name.trim(),
          email: email.trim(),
          is_active: isActive,
          role_ids: selectedRoleIDs,
        }
        if (password) {
          payload.password = password
        }
        const updated = await usersApi.update(initialUser.id, payload)
        onSaved(updated)
      }
    } catch (e) {
      const msg =
        e instanceof ApiError
          ? `${e.message} (HTTP ${e.status})`
          : e instanceof Error
          ? e.message
          : t("Save failed")
      setError(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={mode === "create" ? t("Create user") : t("Edit {name}", { name: initialUser?.name ?? t("user") })}
      description={
        mode === "create"
          ? t("A new account will be created. The user can change their own password later.")
          : t("Leave the password blank to keep the existing password.")
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            {t("Cancel")}
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t("Saving...")}
              </>
            ) : mode === "create" ? (
              t("Create")
            ) : (
              t("Save")
            )}
          </Button>
        </>
      }
    >
      {error && (
        <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {t(error)}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="user-name">{t("Name")}</Label>
          <Input
            id="user-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jane Doe"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="user-email">{t("Email")}</Label>
          <Input
            id="user-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="jane@example.com"
            // email is locked once created; admins cannot steal accounts by
            // silently rewiring a password-reset vector.
            disabled={mode === "edit"}
          />
        </div>
      </div>

      {mode === "edit" && (
        <div className="space-y-2">
          <Label htmlFor="user-password">
            {t("New password")}{" "}
            <span className="text-muted-foreground font-normal">
              {t("(optional — leave blank to keep)")}
            </span>
          </Label>
          <Input
            id="user-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
          />
        </div>
      )}

      {mode === "create" && (
        <div className="space-y-2">
          <Label htmlFor="user-password-create">{t("Password")}</Label>
          <Input
            id="user-password-create"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
          />
        </div>
      )}

      <div className="space-y-2">
        <Label>{t("Roles")}</Label>
        {availableRoles.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {t("No roles defined yet. Create roles from the Roles tab first.")}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2 rounded-lg border p-3 bg-muted/30">
            {availableRoles.map((role) => {
              const checked = selectedRoleIDs.includes(role.id)
              return (
                <label
                  key={role.id}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs cursor-pointer transition-colors ${
                    checked
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background hover:bg-muted"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    onChange={() => toggleRole(role.id)}
                  />
                  <span className="font-medium">{role.name}</span>
                  <span
                    className={`text-xs ${
                      checked
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground"
                    }`}
                  >
                    {t("{count} perms", { count: role.permissions.length })}
                  </span>
                </label>
              )
            })}
          </div>
        )}
      </div>

      {mode === "edit" && (
        <div className="flex items-center gap-2">
          <input
            id="user-active"
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border"
          />
          <Label htmlFor="user-active" className="cursor-pointer">
            {t("Account is active")}
          </Label>
        </div>
      )}
    </ModalShell>
  )
}
