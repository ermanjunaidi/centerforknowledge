import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import { ArrowLeft, BookOpen, ExternalLink, FileText, Loader2, Quote, Star } from "lucide-react"
import { ApiError, siteApi } from "@/lib/api"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import ThemeToggle from "@/components/ThemeToggle"
import { useI18n } from "@/i18n/i18n-context"
import type { Resource } from "@/lib/types"

// Halaman detail artikel research (gaya Google Scholar / doi.org):
// judul, penulis, jurnal + tanggal, jumlah sitasi, abstrak, DOI, dan link
// sumber asli. Semua data dari database (Admin Dashboard → Content →
// Resources) — tanpa data dummy.

function authorsOf(r: Resource): string[] {
  return r.authors
    ? r.authors.split(",").map((a) => a.trim()).filter(Boolean)
    : []
}

function doiLink(r: Resource): string {
  return r.doi ? `https://doi.org/${r.doi}` : ""
}

function domainOf(r: Resource): string {
  if (!r.source_url) return ""
  try {
    return new URL(r.source_url).hostname.replace(/^www\./, "")
  } catch {
    return r.source_url.split("/")[0] || ""
  }
}

export default function ResearchArticlePage() {
  const { slug } = useParams<{ slug: string }>()
  const { lang, locale, t } = useI18n()
  const [resource, setResource] = useState<Resource | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const bundle = await siteApi.get(lang)
        if (cancelled) return
        setResource(
          bundle.resources.find((r) => r.slug === slug) ?? null,
        )
        setError(null)
      } catch (e) {
        if (cancelled) return
        setError(
          e instanceof ApiError
            ? t("Failed to load the article from the server. ({message})", { message: e.message })
            : t("The server could not be reached — the article could not be loaded."),
        )
        setResource(null)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [slug, lang, t])

  const back = (
    <Link
      to="/research"
      className="inline-flex items-center gap-1.5 text-sm text-serp-link hover:underline"
    >
      <ArrowLeft className="h-4 w-4" />
      {t("Back to search results")}
    </Link>
  )

  return (
    <div className="flex min-h-svh flex-col bg-serp-bg font-sans text-serp-fg antialiased">
      <header className="sticky top-0 z-40 border-b border-serp-line bg-serp-bg">
        <div className="flex items-center gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2 shrink-0"
            title={t("Back to home")}
          >
            <BookOpen className="h-6 w-6 rounded-full bg-serp-blue/10 p-1 text-serp-blue" />
            <span className="text-xl text-serp-muted">{t("Articles")}</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      {error && (
        <div className="bg-serp-notice px-4 text-center text-xs text-serp-notice-fg sm:px-6 lg:px-8">
          {error}
        </div>
      )}

      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {back}

        {resource === undefined ? (
          <div className="flex items-center justify-center gap-3 py-24 text-serp-muted">
            <Loader2 className="h-5 w-5 animate-spin" />
            {t("Loading article…")}
          </div>
        ) : resource === null ? (
          <div className="py-24 text-center text-serp-muted">
            <p className="font-medium text-serp-fg">{t("Article not found.")}</p>
            <p className="mt-1 text-sm">
              {t("The article may have been removed or its address changed.")}
            </p>
          </div>
        ) : (
          <article className="pt-6">
            <h1 className="text-2xl leading-snug text-serp-link xl:text-3xl">
              {resource.title}
            </h1>

            <div className="mt-2 text-[15px] leading-snug">
              <span className="text-serp-url">
                {authorsOf(resource).join(", ") || t("Unknown author")}
              </span>
              {resource.journal && (
                <span className="text-serp-muted">
                  {" "}
                  - {resource.journal}
                </span>
              )}
              {resource.published_date && (
                <span className="text-serp-muted">
                  ,{" "}
                  {new Intl.DateTimeFormat(locale, {
                    year: "numeric",
                    month: "long",
                  }).format(new Date(resource.published_date))}
                </span>
              )}
            </div>

            {/* Statematik ala scholar: sitasi, versi, kutip, simpan */}
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
              {resource.citations > 0 && (
                <span className="text-serp-link">
                  {t("Cited by {count}", { count: resource.citations })}
                </span>
              )}
              {resource.versions_count > 0 && (
                <span className="text-serp-link">
                  {t("All {count} versions", { count: resource.versions_count })}
                </span>
              )}
              <button type="button" className="flex cursor-pointer items-center gap-1 text-serp-link hover:underline">
                <Star className="h-3.5 w-3.5" />
                {t("Save")}
              </button>
              <button type="button" className="flex cursor-pointer items-center gap-1 text-serp-link hover:underline">
                <Quote className="h-3.5 w-3.5" />
                {t("Cite")}
              </button>
            </div>

            <hr className="my-6 border-serp-line" />

            {/* Akses artikel asli */}
            {(doiLink(resource) || resource.source_url) && (
              <div className="space-y-2 text-sm">
                <h2 className="font-medium text-serp-fg">{t("Access the article")}</h2>
                {doiLink(resource) && (
                  <p className="text-serp-link">
                    <a
                      href={doiLink(resource)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      DOI: {resource.doi}
                    </a>
                  </p>
                )}
                {resource.source_url && (
                  <p className="text-serp-link">
                    <a
                      href={resource.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {domainOf(resource)}
                      <span className="sr-only">— {t("open the original source")}</span>
                    </a>
                  </p>
                )}
              </div>
            )}

            {resource.summary && (
              <>
                <hr className="my-6 border-serp-line" />
                <section className="space-y-2">
                  <h2 className="font-medium text-serp-fg">{t("Abstract")}</h2>
                  <p className="text-[15px] leading-relaxed text-serp-snippet">
                    {resource.summary}
                  </p>
                </section>
              </>
            )}

            {resource.topic && (
              <p className="mt-8 inline-block rounded-full bg-serp-blue/10 px-3 py-1 text-xs font-medium text-serp-blue">
                {resource.topic.name}
              </p>
            )}
          </article>
        )}
      </div>
    </div>
  )
}
