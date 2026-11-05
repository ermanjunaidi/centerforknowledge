import { useEffect, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router"
import { BookOpen, ChevronLeft, ChevronRight, Loader2, MailPlus, Star, Quote, ExternalLink } from "lucide-react"
import { ApiError, siteApi } from "@/lib/api"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import ThemeToggle from "@/components/ThemeToggle"
import { useI18n } from "@/i18n/i18n-context"
import type { Resource } from "@/lib/types"

// Halaman "Research" bergaya hasil penelusuran Google Scholar (sesuai mockup).
// Semua metadata artikel (penulis, jurnal, sitasi, versi) datang dari database
// — TIDAK ADA data dummy. Field metadata dikelola dari Admin Dashboard →
// Content → Resources. Judul artikel dapat diklik → halaman detail
// /research/:slug. Daftar dipaginasi ala Google Scholar.

const PER_PAGE = 10

interface ScholarRow {
  resource: Resource
}

function yearOf(r: Resource): number | null {
  if (!r.published_date) return null
  const y = new Date(r.published_date).getFullYear()
  return Number.isNaN(y) ? null : y
}

// Domain PDF untuk kolom kanan (dari source_url asli artikel).
function domainOf(r: Resource): string {
  if (!r.source_url) return ""
  try {
    return new URL(r.source_url).hostname.replace(/^www\./, "")
  } catch {
    return r.source_url.split("/")[0] || ""
  }
}

function authorsOf(r: Resource): string[] {
  return r.authors
    ? r.authors.split(",").map((a) => a.trim()).filter(Boolean)
    : []
}

type DateFilter = "all" | 2026 | 2025 | 2022
type SortMode = "relevansi" | "tanggal"

function SidebarHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[15px] leading-tight text-serp-active">
      {children}
    </h3>
  )
}

export default function ResearchPage() {
  const { lang, locale, t } = useI18n()
  const [rows, setRows] = useState<ScholarRow[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  // ?q= dari form search landing mengisi kotak pencarian; ikut berubah bila
  // URL berganti saat halaman sudah terbuka.
  const [searchParams] = useSearchParams()
  const urlQuery = searchParams.get("q") ?? ""
  const [query, setQuery] = useState(urlQuery)
  const [lastUrlQuery, setLastUrlQuery] = useState(urlQuery)
  if (urlQuery !== lastUrlQuery) {
    setLastUrlQuery(urlQuery)
    setQuery(urlQuery)
  }
  const [dateFilter, setDateFilter] = useState<DateFilter>("all")
  const [sortMode, setSortMode] = useState<SortMode>("relevansi")
  const [includeCitations, setIncludeCitations] = useState(true)
  const [page, setPage] = useState(1)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const bundle = await siteApi.get(lang)
        if (cancelled) return
        setRows(
          bundle.resources
            .filter((r) => r.resource_type === "research")
            .map((r) => ({ resource: r })),
        )
        setLoadError(null)
      } catch (e) {
        if (cancelled) return
        // Backend tidak tersedia → tampilkan pesan error, tanpa data dummy.
        setRows([])
        setLoadError(
          e instanceof ApiError
            ? t("Failed to load articles from the server. ({message})", { message: e.message })
            : t("The server could not be reached — articles could not be loaded."),
        )
      }
    })()
    return () => {
      cancelled = true
    }
  }, [lang, t])

  const filtered = useMemo(() => {
    if (!rows) return []
    let list = rows
    if (query.trim()) {
      const q = query.trim().toLowerCase()
      list = list.filter((row) =>
        `${row.resource.title} ${row.resource.summary} ${row.resource.authors} ${row.resource.journal}`
          .toLowerCase()
          .includes(q),
      )
    }
    if (dateFilter !== "all") {
      list = list.filter((row) => {
        const y = yearOf(row.resource)
        return y != null && y >= dateFilter
      })
    }
    if (sortMode === "tanggal") {
      list = [...list].sort(
        (a, b) =>
          (b.resource.published_date
            ? new Date(b.resource.published_date).valueOf()
            : 0) -
            (a.resource.published_date
              ? new Date(a.resource.published_date).valueOf()
              : 0) ||
          a.resource.title.localeCompare(b.resource.title),
      )
    }
    return list
  }, [rows, query, dateFilter, sortMode])

  // Reset ke halaman 1 setiap filter berubah; ambil slice untuk halaman aktif.
  const pageCount = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const safePage = Math.min(page, pageCount)
  const visible = useMemo(
    () =>
      filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE),
    [filtered, safePage],
  )

  const changePage = (p: number) => {
    setPage(Math.min(Math.max(1, p), pageCount))
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="flex min-h-svh flex-col bg-serp-bg font-sans text-serp-fg antialiased">
      {/* ── Bar atas ala Scholar ─────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-serp-line bg-serp-bg">
        <div className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-6 lg:gap-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2 shrink-0"
            title={t("Back to home")}
          >
            <BookOpen className="h-6 w-6 rounded-full bg-serp-blue/10 p-1 text-serp-blue" />
            <span className="text-xl text-serp-muted">{t("Articles")}</span>
          </Link>
          <div className="relative order-last min-w-0 basis-full sm:order-none sm:basis-auto sm:flex-1 sm:max-w-xl">
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder={t("Search research articles…")}
              className="w-full rounded-full border border-serp-input bg-serp-bg px-5 py-2.5 text-sm shadow-none outline-none transition focus:border-serp-blue focus:ring-1 focus:ring-serp-blue/30"
            />
          </div>
          <span className="hidden text-sm text-serp-meta sm:inline">
            {t("About {count} results", { count: filtered.length })}
          </span>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      {loadError && (
        <div className="bg-serp-notice px-4 text-center text-xs text-serp-notice-fg sm:px-6 lg:px-8">
          {loadError}
        </div>
      )}

      {/* ── Isi: sidebar filter + daftar artikel ─────────────────────── */}
      <div className="mx-auto flex w-full max-w-[1390px] flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Sidebar filter */}
        <aside className="hidden w-56 shrink-0 text-sm md:block">
          <div className="space-y-1.5">
            <SidebarHeading>
              <span className="text-serp-red">{t("Any time")}</span>
            </SidebarHeading>
            {(
              [
                [2026, t("Since {year}", { year: 2026 })],
                [2025, t("Since {year}", { year: 2025 })],
                [2022, t("Since {year}", { year: 2022 })],
              ] as [DateFilter, string][]
            ).map(([value, label]) => (
              <SidebarHeading key={label}>
                <button
                  type="button"
                  onClick={() => {
                    setDateFilter(dateFilter === value ? "all" : value)
                    setPage(1)
                  }}
                  className={`cursor-pointer text-left hover:underline ${
                    dateFilter === value ? "text-serp-red" : ""
                  }`}
                >
                  {label}
                </button>
              </SidebarHeading>
            ))}
            <SidebarHeading>{t("Custom range…")}</SidebarHeading>
          </div>

          <hr className="my-4 border-serp-line" />

          <div className="space-y-1.5">
            <SidebarHeading>
              {t("Sort by") + " "}
              <button
                type="button"
                onClick={() => setSortMode("relevansi")}
                className={`cursor-pointer hover:underline ${
                  sortMode === "relevansi" ? "text-serp-red" : ""
                }`}
              >
                {t("relevance")}
              </button>
            </SidebarHeading>
            <SidebarHeading>
              {t("Sort by") + " "}
              <button
                type="button"
                onClick={() => setSortMode("tanggal")}
                className={`cursor-pointer hover:underline ${
                  sortMode === "tanggal" ? "text-serp-red" : ""
                }`}
              >
                {t("date")}
              </button>
            </SidebarHeading>
          </div>

          <hr className="my-4 border-serp-line" />

          <div className="space-y-1.5">
            <SidebarHeading>
              <span className="text-serp-red">{t("Any type")}</span>
            </SidebarHeading>
            <SidebarHeading>{t("Review articles")}</SidebarHeading>
          </div>

          <hr className="my-4 border-serp-line" />

          <label className="flex items-center gap-2 text-serp-muted">
            <input type="checkbox" className="h-4 w-4 rounded-sm border-serp-input" />
            {t("include patents")}
          </label>
          <label className="mt-2 flex items-center gap-2 text-serp-muted">
            <input
              type="checkbox"
              checked={includeCitations}
              onChange={(e) => setIncludeCitations(e.target.checked)}
              className="h-4 w-4 rounded-sm border-serp-input"
            />
            {t("include citations")}
          </label>

          <button
            type="button"
            className="mt-4 flex cursor-pointer items-center gap-2 text-serp-blue hover:underline"
          >
            <MailPlus className="h-4 w-4" />
            {t("Create alert")}
          </button>
        </aside>

        {/* Daftar artikel */}
        <main className="min-w-0 flex-1 flex flex-col">
          <div className="flex-1">
            {rows === null ? (
              <div className="flex items-center justify-center gap-3 py-24 text-serp-muted">
                <Loader2 className="h-5 w-5 animate-spin" />
                {t("Loading articles…")}
              </div>
            ) : visible.length === 0 ? (
              <div className="py-24 text-center text-serp-muted">
                <p className="font-medium text-serp-fg">
                  {t("Your search did not match any articles.")}
                </p>
                <p className="mt-1 text-sm">
                  {t("Try different keywords, or manage the data in Admin Dashboard → Content → Resources (type “research”).")}
                </p>
              </div>
            ) : (
              <ol className="max-w-3xl space-y-8">
                {visible.map((row) => {
                  const r = row.resource
                  const authors = authorsOf(r)
                  const domain = domainOf(r)
                  return (
                    <li key={r.id} className="flex gap-6">
                      <article className="min-w-0 flex-1">
                        <h3 className="text-lg leading-snug">
                          <Link
                            to={`/research/${r.slug}`}
                            className="text-serp-link hover:underline xl:text-xl"
                          >
                            {r.title}
                          </Link>
                        </h3>
                        <p className="mt-0.5 text-[13px] leading-snug">
                          {authors.length > 0 && (
                            <span className="text-serp-url">
                              {authors.join(", ")}
                            </span>
                          )}
                          {(authors.length > 0 || r.journal) && (
                            <span className="text-serp-muted">
                              {authors.length > 0 ? " " : ""}
                              - {r.journal}
                              {r.journal ? "," : ""}
                            </span>
                          )}
                          <span className="text-serp-muted">
                            {" "}
                            {r.published_date
                              ? new Intl.DateTimeFormat(locale, {
                                  year: "numeric",
                                  month: "long",
                                }).format(new Date(r.published_date))
                              : t("no date")}
                          </span>
                        </p>
                        <p className="mt-1 text-[13px] leading-snug text-serp-snippet">
                          {r.summary}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
                          <button type="button" className="flex cursor-pointer items-center gap-1 text-serp-link hover:underline">
                            <Star className="h-3.5 w-3.5" />
                            {t("Save")}
                          </button>
                          <button type="button" className="flex cursor-pointer items-center gap-1 text-serp-link hover:underline">
                            <Quote className="h-3.5 w-3.5" />
                            {t("Cite")}
                          </button>
                          {r.citations > 0 && (
                            <span className="text-serp-link">
                              {t("Cited by {count}", { count: r.citations })}
                            </span>
                          )}
                          <Link
                            to={`/research/${r.slug}`}
                            className="text-serp-link hover:underline"
                          >
                            {t("Related articles")}
                          </Link>
                          {r.versions_count > 0 && (
                            <Link
                              to={`/research/${r.slug}`}
                              className="text-serp-link hover:underline"
                            >
                              {t("All {count} versions", { count: r.versions_count })}
                            </Link>
                          )}
                          {r.source_url && (
                            <a
                              href={r.source_url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1 text-serp-link hover:underline"
                            >
                              {domain && <span>{domain}</span>}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </article>

                      {/* Kolom kanan: akses PDF dari link asli artikel */}
                      {domain && (
                        <div className="hidden w-48 shrink-0 text-[13px] lg:block">
                          <a
                            href={r.source_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-serp-link hover:underline"
                          >
                            [<span className="text-serp-snippet">PDF</span>] {domain}
                          </a>
                          <p className="mt-1 text-serp-link">◆ {t("Quick read")}</p>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ol>
            )}
          </div>

          {/* ── Pagination ala Google Scholar ─────────────────────────── */}
          {rows !== null && (
            <nav
              className="mt-10 flex min-w-0 max-w-3xl items-center justify-center gap-2 py-4 text-sm"
              aria-label={t("Pagination")}
            >
              {pageCount > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => changePage(safePage - 1)}
                    disabled={safePage <= 1}
                    className="flex items-center gap-1 rounded px-3 py-2 text-serp-link hover:bg-serp-hover disabled:cursor-not-allowed disabled:text-serp-disabled disabled:hover:bg-transparent"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    O_O
                    <span className="sr-only">{t("Previous page")}</span>
                  </button>
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => changePage(p)}
                      aria-current={p === safePage ? "page" : undefined}
                      className={`min-w-10 rounded px-3 py-2 text-center ${
                        p === safePage
                          ? "bg-serp-active font-medium text-serp-fg"
                          : "text-serp-link underline-offset-2 hover:underline"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => changePage(safePage + 1)}
                    disabled={safePage >= pageCount}
                    className="flex items-center gap-1 rounded px-3 py-2 text-serp-link hover:bg-serp-hover disabled:cursor-not-allowed disabled:text-serp-disabled disabled:hover:bg-transparent"
                  >
                    ›»
                    <ChevronRight className="h-4 w-4" />
                    <span className="sr-only">{t("Next page")}</span>
                  </button>
                </>
              )}
            </nav>
          )}

          {/* Penelusuran terkait */}
          {visible.length > 0 && (
            <section className="max-w-3xl pt-10">
              <h2 className="text-xl text-serp-fg">{t("Related searches")}</h2>
              <div className="mt-4 grid grid-cols-1 gap-x-16 gap-y-2 sm:grid-cols-2">
                {["health", "climate", "education", "environment", "mangrove", "steam"].map((term) => (
                  <p key={term} className="text-[15px]">
                    <span className="text-serp-fg">{t("article")} </span>
                    <button
                      type="button"
                      onClick={() => {
                        setQuery(t(term))
                        setPage(1)
                      }}
                      className="cursor-pointer font-bold text-serp-link hover:underline"
                    >
                      {t(term)}
                    </button>
                  </p>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}
