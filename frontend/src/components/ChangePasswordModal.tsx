import { useState } from "react"
import { Eye, EyeOff, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ModalShell } from "@/components/UserModal"
import { authApi } from "@/lib/api"
import { useI18n } from "@/i18n/i18n-context"

interface ChangePasswordModalProps {
  onClose: () => void
}

// ChangePasswordModal lets the signed-in user rotate their own password,
// regardless of RBAC permissions (the endpoint only needs a valid JWT and
// acts on the token's user id). On success the user stays logged in — the
// existing token remains valid until expiry.
export default function ChangePasswordModal({ onClose }: ChangePasswordModalProps) {
  const { t } = useI18n()
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [confirm, setConfirm] = useState("")
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!current || !next || !confirm) {
      setError(t("Please fill in all fields"))
      return
    }
    if (next.length < 6) {
      setError(t("The new password must be at least 6 characters."))
      return
    }
    if (next !== confirm) {
      setError(t("The new password confirmation does not match."))
      return
    }
    setBusy(true)
    try {
      await authApi.changePassword(current, next)
      setDone(true)
    } catch (err) {
      setError(err instanceof Error ? t(err.message) : t("Failed to change password"))
    } finally {
      setBusy(false)
    }
  }

  const type = show ? "text" : "password"

  return (
    <ModalShell
      open
      onClose={onClose}
      size="sm"
      title={t("Change Password")}
      description={t("Change the password of your own account. Active sessions on other devices keep working until their token expires.")}
      footer={
        done ? (
          <Button onClick={onClose}>{t("Close")}</Button>
        ) : (
          <>
            <Button variant="outline" onClick={onClose} disabled={busy}>
              {t("Cancel")}
            </Button>
            <Button onClick={handleSubmit} disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("Save new password")}
            </Button>
          </>
        )
      }
    >
      {done ? (
        <div className="rounded-lg bg-muted px-3 py-2 text-sm">
          {t("Password changed successfully.")}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="cp-current">{t("Current password")}</Label>
            <Input
              id="cp-current"
              type={type}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              autoComplete="current-password"
              className="pr-10"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="cp-new">{t("New password")}</Label>
              <button
                type="button"
                onClick={() => setShow(!show)}
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label={show ? t("Hide password") : t("Show password")}
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                id="cp-new"
                type={show ? "text" : "password"}
                value={next}
                onChange={(e) => setNext(e.target.value)}
                autoComplete="new-password"
              />
              <Input
                id="cp-confirm"
                type={show ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                placeholder={t("Repeat the new password")}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {t("At least 6 characters. The right field is for confirmation.")}
            </p>
          </div>
          <button type="submit" className="hidden" aria-hidden tabIndex={-1} />
        </form>
      )}
    </ModalShell>
  )
}
