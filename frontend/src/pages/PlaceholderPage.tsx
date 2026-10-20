import { Link } from "react-router"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import { useI18n } from "@/i18n/i18n-context"

// Halaman sementara (placeholder) untuk route navbar yang belum diisi:
// Research, Data, Insights, Our Approach, Our Work. Konten asli menyusul.
export default function PlaceholderPage({ title }: { title: string }) {
  const { t } = useI18n()
  return (
    <div className="flex min-h-svh flex-col bg-white font-sans text-[#1a1a1a] antialiased">
      <header className="sticky top-0 z-40 border-b border-[#e5e0d2] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[96px] max-w-[1390px] items-center px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="text-sm font-bold text-[#7c6d2a] transition-colors hover:text-[#1a1a1a]"
          >
            ← {t("Back to home")}
          </Link>
          <LanguageSwitcher className="ml-auto" />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4">
        <div className="text-center">
          <h1 className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-2xl font-bold uppercase tracking-[0.14em] text-[#7c6d2a] sm:text-3xl">
            <span className="h-px w-8 bg-[#bdbd45]" />
            <span className="h-px w-8 bg-[#bdbd45]" />
            {t(title)}
          </h1>
          <p className="mt-4 text-sm text-[#8f8e6d]">{t("This page is coming soon.")}</p>
        </div>
      </main>
    </div>
  )
}
