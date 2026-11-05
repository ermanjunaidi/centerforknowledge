import { Link } from "react-router"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import ThemeToggle from "@/components/ThemeToggle"
import { useI18n } from "@/i18n/i18n-context"

// Fallback untuk route yang tidak terdaftar (link lama / salah ketik) —
// sebelumnya tampil layar putih kosong.
export default function NotFoundPage() {
  const { t } = useI18n()
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center gap-4 bg-background px-6 text-center font-sans text-site-fg antialiased">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-site-olive">404</p>
      <h1 className="text-2xl font-bold sm:text-3xl">{t("Page not found")}</h1>
      <p className="max-w-md text-sm text-site-text">
        {t("The page you are looking for does not exist or has been moved.")}
      </p>
      <Link
        to="/"
        className="rounded-sm border border-site-olive px-4 py-2 text-sm font-bold text-site-olive transition-colors hover:bg-site-olive hover:text-site-on-olive"
      >
        {t("Back to home")}
      </Link>
    </div>
  )
}
