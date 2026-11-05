import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { useAuth } from "@/context/auth-context"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import ThemeToggle from "@/components/ThemeToggle"
import { useI18n } from "@/i18n/i18n-context"
import { Loader2, Eye, EyeOff, Home } from "lucide-react"
import logocki from "@/assets/ckigroup.svg"

export default function LoginPage() {
  const { login } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (!email || !password) {
      setError(t("Please fill in all fields"))
      return
    }
    setLoading(true)
    try {
      await login(email, password)
      navigate("/admin")
    } catch (err) {
      setError(err instanceof Error ? t(err.message) : t("Login failed"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-site-cream px-4">
      {/* Explicit way back to the landing page / beranda. */}
      <div className="mb-4 flex w-full max-w-sm items-center justify-between">
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
        <Link
          to="/"
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <Home className="h-4 w-4" />
          {t("Home")}
        </Link>
      </div>

      <Link
        to="/"
        className="mb-8 flex items-center gap-3 hover:opacity-80 transition-opacity"
      >
        <img src={logocki} alt="CKI" className="h-16 w-auto" />
        <span className="flex flex-col leading-tight">
          <span className="text-sm font-bold uppercase tracking-[0.08em] text-site-olive">
            Center For Knowledge
          </span>
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-site-khaki">
            Indonesia
          </span>
        </span>
      </Link>

      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle>{t("Welcome back")}</CardTitle>
          <CardDescription>{t("Sign in to your account")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">{t("Email")}</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">{t("Password")}</Label>
                <button
                  type="button"
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  {t("Forgot password?")}
                </button>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("Signing in...")}
                </>
              ) : (
                t("Sign In")
              )}
            </Button>

            <p className="text-center text-sm text-muted-foreground">
              {t("Don't have an account?")}{" "}
              <Link
                to="/register"
                className="font-medium text-primary hover:underline"
              >
                {t("Sign up")}
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
