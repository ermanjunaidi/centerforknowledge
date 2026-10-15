import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router"
import { BookOpen, ChevronLeft, ChevronRight, Loader2, MailPlus, Star, Quote, ExternalLink } from "lucide-react"
import { ApiError, siteApi } from "@/lib/api"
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
    <h3 className="text-[15px] leading-tight text-[#d1d1d1]">
      {children}
    </h3>
  )
}

export default function ResearchPage() {
  const [rows, setRows] = useState<ScholarRow[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [dateFilter, setDateFilter] = useState<DateFilter>("all")
  const [sortMode, setSortMode] = useState<SortMode>("relevansi")
  const [includeCitations, setIncludeCitations] = useState(true)
  const [page, setPage] = useState(1)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const bundle = await siteApi.get()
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
            ? `Gagal memuat artikel dari server. (${e.message})`
            : "Server tidak dapat dihubungi — artikel tidak dapat dimuat.",
        )
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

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
    <div className="flex min-h-svh flex-col bg-white font-sans text-[#202124] antialiased">
      {/* ── Bar atas ala Scholar ─────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-[#ebebeb] bg-white">
        <div className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-6 lg:gap-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2 shrink-0"
            title="Kembali ke beranda"
          >
            <BookOpen className="h-6 w-6 rounded-full bg-[#1a73e8]/10 p-1 text-[#1a73e8]" />
            <span className="text-xl text-[#5f6368]">Artikel</span>
          </Link>
          <div className="relative min-w-0 flex-1 sm:max-w-xl">
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Cari artikel research…"
              className="w-full rounded-full border border-[#dfe1e5] bg-white px-5 py-2.5 text-sm shadow-none outline-none transition focus:border-[#1a73e8] focus:ring-1 focus:ring-[#1a73e8]/30"
            />
          </div>
          <span className="hidden text-sm text-[#70757a] sm:inline">
            Sekitar {filtered.length} hasil (0,09 dtk)
          </span>
        </div>
      </header>

      {loadError && (
        <div className="bg-[#fef7e0] px-4 text-center text-xs text-[#7c5b00] sm:px-6 lg:px-8">
          {loadError}
        </div>
      )}

      {/* ── Isi: sidebar filter + daftar artikel ─────────────────────── */}
      <div className="mx-auto flex w-full max-w-[1390px] flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Sidebar filter */}
        <aside className="hidden w-56 shrink-0 text-sm md:block">
          <div className="space-y-1.5">
            <SidebarHeading>
              <span className="text-[#d93025]">Kapan saja</span>
            </SidebarHeading>
            {(
              [
                [2026, "Sejak 2026"],
                [2025, "Sejak 2025"],
                [2022, "Sejak 2022"],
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
                    dateFilter === value ? "text-[#d93025]" : ""
                  }`}
                >
                  {label}
                </button>
              </SidebarHeading>
            ))}
            <SidebarHeading>Rentang khusus…</SidebarHeading>
          </div>

          <hr className="my-4 border-[#ebebeb]" />

          <div className="space-y-1.5">
            <SidebarHeading>
              {"Urutkan menurut "}
              <button
                type="button"
                onClick={() => setSortMode("relevansi")}
                className={`cursor-pointer hover:underline ${
                  sortMode === "relevansi" ? "text-[#d93025]" : ""
                }`}
              >
                relevansi
              </button>
            </SidebarHeading>
            <SidebarHeading>
              {"Urutkan menurut "}
              <button
                type="button"
                onClick={() => setSortMode("tanggal")}
                className={`cursor-pointer hover:underline ${
                  sortMode === "tanggal" ? "text-[#d93025]" : ""
                }`}
              >
                tanggal
              </button>
            </SidebarHeading>
          </div>

          <hr className="my-4 border-[#ebebeb]" />

          <div className="space-y-1.5">
            <SidebarHeading>
              <span className="text-[#d93025]">Semua jenis</span>
            </SidebarHeading>
            <SidebarHeading>Artikel kajian</SidebarHeading>
          </div>

          <hr className="my-4 border-[#ebebeb]" />

          <label className="flex items-center gap-2 text-[#5f6368]">
            <input type="checkbox" className="h-4 w-4 rounded-sm border-[#dfe1e5]" />
            sertakan paten
          </label>
          <label className="mt-2 flex items-center gap-2 text-[#5f6368]">
            <input
              type="checkbox"
              checked={includeCitations}
              onChange={(e) => setIncludeCitations(e.target.checked)}
              className="h-4 w-4 rounded-sm border-[#dfe1e5]"
            />
            mencakup kutipan
          </label>

          <button
            type="button"
            className="mt-4 flex cursor-pointer items-center gap-2 text-[#1a73e8] hover:underline"
          >
            <MailPlus className="h-4 w-4" />
            Buat notifikasi
          </button>
        </aside>

        {/* Daftar artikel */}
        <main className="min-w-0 flex-1 flex flex-col">
          <div className="flex-1">
            {rows === null ? (
              <div className="flex items-center justify-center gap-3 py-24 text-[#5f6368]">
                <Loader2 className="h-5 w-5 animate-spin" />
                Memuat artikel…
              </div>
            ) : visible.length === 0 ? (
              <div className="py-24 text-center text-[#5f6368]">
                <p className="font-medium text-[#202124]">
                  Artikel Anda tidak sesuai dengan dokumen apa pun.
                </p>
                <p className="mt-1 text-sm">
                  Coba kata kunci lain, atau kelola data lewat Admin Dashboard →
                  Content → Resources (resource_type "research").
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
                            className="text-[#1a0dab] hover:underline xl:text-xl"
                          >
                            {r.title}
                          </Link>
                        </h3>
                        <p className="mt-0.5 text-[13px] leading-snug">
                          {authors.length > 0 && (
                            <span className="text-[#006621]">
                              {authors.join(", ")}
                            </span>
                          )}
                          {(authors.length > 0 || r.journal) && (
                            <span className="text-[#5f6368]">
                              {authors.length > 0 ? " " : ""}
                              - {r.journal}
                              {r.journal ? "," : ""}
                            </span>
                          )}
                          <span className="text-[#5f6368]">
                            {" "}
                            {r.published_date
                              ? new Intl.DateTimeFormat("id-ID", {
                                  year: "numeric",
                                  month: "long",
                                }).format(new Date(r.published_date))
                              : "tanpa tanggal"}
                          </span>
                        </p>
                        <p className="mt-1 text-[13px] leading-snug text-[#4d5156]">
                          {r.summary}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
                          <button type="button" className="flex cursor-pointer items-center gap-1 text-[#1a0dab] hover:underline">
                            <Star className="h-3.5 w-3.5" />
                            Simpan
                          </button>
                          <button type="button" className="flex cursor-pointer items-center gap-1 text-[#1a0dab] hover:underline">
                            <Quote className="h-3.5 w-3.5" />
                            Kutip
                          </button>
                          {r.citations > 0 && (
                            <span className="text-[#1a0dab]">
                              Dirujuk {r.citations} kali
                            </span>
                          )}
                          <Link
                            to={`/research/${r.slug}`}
                            className="text-[#1a0dab] hover:underline"
                          >
                            Artikel terkait
                          </Link>
                          {r.versions_count > 0 && (
                            <Link
                              to={`/research/${r.slug}`}
                              className="text-[#1a0dab] hover:underline"
                            >
                              {r.versions_count} versi
                            </Link>
                          )}
                          {r.source_url && (
                            <a
                              href={r.source_url}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center gap-1 text-[#1a0dab] hover:underline"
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
                            className="text-[#1a0dab] hover:underline"
                          >
                            [<span className="text-[#4d5156]">PDF</span>] {domain}
                          </a>
                          <p className="mt-1 text-[#1a0dab]">◆ Baca cepat</p>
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
              aria-label="Penomoran halaman"
            >
              {pageCount > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => changePage(safePage - 1)}
                    disabled={safePage <= 1}
                    className="flex items-center gap-1 rounded px-3 py-2 text-[#1a0dab] hover:bg-[#f1f3f4] disabled:cursor-not-allowed disabled:text-[#c1c1c1] disabled:hover:bg-transparent"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    O_O
                    <span className="sr-only">Halaman sebelumnya</span>
                  </button>
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => changePage(p)}
                      aria-current={p === safePage ? "page" : undefined}
                      className={`min-w-10 rounded px-3 py-2 text-center ${
                        p === safePage
                          ? "bg-[#d1d1d1] font-medium text-[#202124]"
                          : "text-[#1a0dab] underline-offset-2 hover:underline"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => changePage(safePage + 1)}
                    disabled={safePage >= pageCount}
                    className="flex items-center gap-1 rounded px-3 py-2 text-[#1a0dab] hover:bg-[#f1f3f4] disabled:cursor-not-allowed disabled:text-[#c1c1c1] disabled:hover:bg-transparent"
                  >
                    ›»
                    <ChevronRight className="h-4 w-4" />
                    <span className="sr-only">Halaman berikutnya</span>
                  </button>
                </>
              )}
            </nav>
          )}

          {/* Penelusuran terkait */}
          {visible.length > 0 && (
            <section className="max-w-3xl pt-10">
              <h2 className="text-xl text-[#202124]">Penelusuran terkait</h2>
              <div className="mt-4 grid grid-cols-1 gap-x-16 gap-y-2 sm:grid-cols-2">
                {[
                  ["artikel", "kesehatan"],
                  ["artikel", "iklim"],
                  ["artikel", "pendidikan"],
                  ["artikel", "lingkungan"],
                  ["artikel", "mangrove"],
                  ["artikel", "steam"],
                ].map(([base, tail]) => (
                  <p key={tail} className="text-[15px]">
                    <span className="text-[#202124]">{base} </span>
                    <span className="cursor-pointer font-bold text-[#1a0dab] hover:underline">
                      {tail}
                    </span>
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
