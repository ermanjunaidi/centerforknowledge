import { Link } from "react-router"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import ThemeToggle from "@/components/ThemeToggle"
import { useI18n } from "@/i18n/i18n-context"

// Halaman sementara (placeholder) untuk route navbar yang belum diisi:
// Research, Data, Insights, Our Approach, Our Work. Konten asli menyusul.
export default function PlaceholderPage({ title }: { title: string }) {
  const { t } = useI18n()
  return (
    <div className="flex min-h-svh flex-col bg-background font-sans text-site-fg antialiased">
      <header className="sticky top-0 z-40 border-b border-site-sand bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[96px] max-w-[1390px] items-center px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="text-sm font-bold text-site-olive transition-colors hover:text-site-fg"
          >
            ← {t("Back to home")}
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4">
        <div className="text-center">
          <h1 className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-2xl font-bold uppercase tracking-[0.14em] text-site-olive sm:text-3xl">
            <span className="h-px w-8 bg-site-lime" />
            <span className="h-px w-8 bg-site-lime" />
            {t(title)}
          </h1>
          <p className="mt-4 text-sm text-site-khaki">{t("This page is coming soon.")}</p>
        </div>
      </main>
    </div>
  )
}
