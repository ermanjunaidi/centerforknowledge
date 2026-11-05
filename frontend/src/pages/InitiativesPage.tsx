import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import { ArrowLeft, ExternalLink, Loader2 } from "lucide-react"
import { ApiError, siteApi } from "@/lib/api"
import type { Initiative } from "@/lib/types"
import NotFoundPage from "@/pages/NotFoundPage"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import ThemeToggle from "@/components/ThemeToggle"
import { useI18n } from "@/i18n/i18n-context"
import InitiativeMeta from "@/components/InitiativeMeta"
import { splitTagline } from "@/lib/initiativeMeta"

// Daftar program (/initiatives) dan detail satu program (/initiatives/:slug).
// Data dari Admin Dashboard → Content → Initiatives; field URL dipakai
// sebagai link "Kunjungi platform" bila berupa alamat luar (https://…).

function isExternal(url: string): boolean {
  return /^https?:\/\//i.test(url)
}

function Shell({ children }: { children: React.ReactNode }) {
  const { t } = useI18n()
  return (
    <div className="flex min-h-svh flex-col bg-background font-sans text-site-fg antialiased">
      <header className="sticky top-0 z-40 border-b border-site-sand bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[72px] max-w-[1390px] items-center px-4 sm:px-6 lg:px-8">
          <Link to="/" className="text-sm font-bold text-site-olive transition-colors hover:text-site-fg">
            ← {t("Back to home")}
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1390px] flex-1 px-4 py-10 sm:px-6 lg:px-8">{children}</main>
    </div>
  )
}

export default function InitiativesPage() {
  const { slug } = useParams<{ slug?: string }>()
  const { lang, t } = useI18n()
  const [items, setItems] = useState<Initiative[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    siteApi
      .get(lang)
      .then((b) => {
        if (!cancelled) setItems(b.initiatives ?? [])
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof ApiError ? `${e.message} (HTTP ${e.status})` : t("Could not connect to the server."))
        }
      })
    return () => {
      cancelled = true
    }
  }, [lang, t])

  if (error) {
    return (
      <Shell>
        <p className="text-sm text-site-text">{t("Programs could not be loaded: {error}", { error })}</p>
      </Shell>
    )
  }
  if (!items) {
    return (
      <Shell>
        <Loader2 className="h-6 w-6 animate-spin text-site-olive" />
      </Shell>
    )
  }

  if (slug) {
    const item = items.find((i) => i.slug === slug)
    if (!item) return <NotFoundPage />
    return (
      <Shell>
        <article className="max-w-3xl">
          <Link to="/initiatives" className="inline-flex items-center gap-1 text-sm font-semibold text-site-olive hover:underline">
            <ArrowLeft className="h-4 w-4" /> {t("All programs")}
          </Link>
          {item.topic?.name && (
            <p className="mt-6 text-xs font-bold uppercase tracking-wider text-site-olive">{item.topic.name}</p>
          )}
          <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl">{item.title}</h1>
          {item.image && (
            <img src={item.image} alt={item.alt} className="mt-6 aspect-[463/330] w-full rounded-md object-cover" />
          )}
          <p className="mt-6 whitespace-pre-line text-lg leading-relaxed text-site-body">{splitTagline(item.tagline).body}</p>
          <InitiativeMeta meta={splitTagline(item.tagline).meta} className="mt-5 text-sm text-site-text" />
          {isExternal(item.url) && (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-2 rounded-sm bg-site-olive px-5 py-2.5 text-sm font-bold text-site-on-olive hover:bg-site-olive-hover"
            >
              {t("Visit platform")} <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </article>
      </Shell>
    )
  }

  return (
    <Shell>
      <h1 className="text-3xl font-bold">{t("Programs & Initiatives")}</h1>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Link
            key={item.id}
            to={`/initiatives/${item.slug}`}
            className="group flex flex-col overflow-hidden rounded-md ring-1 ring-site-sand transition-shadow hover:shadow-md"
          >
            {item.image && <img src={item.image} alt={item.alt} className="aspect-[463/330] w-full object-cover" />}
            <div className="flex flex-1 flex-col p-5">
              <h2 className="text-lg font-bold group-hover:text-site-olive">{item.title}</h2>
              <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-site-text">{splitTagline(item.tagline).body}</p>
              <InitiativeMeta meta={splitTagline(item.tagline).meta} className="mt-auto pt-4 text-site-text" />
            </div>
          </Link>
        ))}
      </div>
    </Shell>
  )
}
