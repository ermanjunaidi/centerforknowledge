import { useEffect, useState } from "react"
import { Link, useParams } from "react-router"
import { ArrowLeft, BookOpen, ExternalLink, FileText, Loader2, Quote, Star } from "lucide-react"
import { ApiError, siteApi } from "@/lib/api"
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
  const [resource, setResource] = useState<Resource | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const bundle = await siteApi.get()
        if (cancelled) return
        setResource(
          bundle.resources.find((r) => r.slug === slug) ?? null,
        )
        setError(null)
      } catch (e) {
        if (cancelled) return
        setError(
          e instanceof ApiError
            ? `Gagal memuat artikel dari server. (${e.message})`
            : "Server tidak dapat dihubungi — artikel tidak dapat dimuat.",
        )
        setResource(null)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [slug])

  const back = (
    <Link
      to="/research"
      className="inline-flex items-center gap-1.5 text-sm text-[#1a0dab] hover:underline"
    >
      <ArrowLeft className="h-4 w-4" />
      Kembali ke hasil penelusuran
    </Link>
  )

  return (
    <div className="flex min-h-svh flex-col bg-white font-sans text-[#202124] antialiased">
      <header className="sticky top-0 z-40 border-b border-[#ebebeb] bg-white">
        <div className="flex items-center gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2 shrink-0"
            title="Kembali ke beranda"
          >
            <BookOpen className="h-6 w-6 rounded-full bg-[#1a73e8]/10 p-1 text-[#1a73e8]" />
            <span className="text-xl text-[#5f6368]">Artikel</span>
          </Link>
        </div>
      </header>

      {error && (
        <div className="bg-[#fef7e0] px-4 text-center text-xs text-[#7c5b00] sm:px-6 lg:px-8">
          {error}
        </div>
      )}

      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {back}

        {resource === undefined ? (
          <div className="flex items-center justify-center gap-3 py-24 text-[#5f6368]">
            <Loader2 className="h-5 w-5 animate-spin" />
            Memuat artikel…
          </div>
        ) : resource === null ? (
          <div className="py-24 text-center text-[#5f6368]">
            <p className="font-medium text-[#202124]">Artikel tidak ditemukan.</p>
            <p className="mt-1 text-sm">
              Artikel mungkin sudah dihapus atau slug-nya berubah.
            </p>
          </div>
        ) : (
          <article className="pt-6">
            <h1 className="text-2xl leading-snug text-[#1a0dab] xl:text-3xl">
              {resource.title}
            </h1>

            <div className="mt-2 text-[15px] leading-snug">
              <span className="text-[#006621]">
                {authorsOf(resource).join(", ") || "Tanpa penulis"}
              </span>
              <span className="text-[#5f6368]">
                {" "}
                - {resource.journal}
              </span>
              {resource.published_date && (
                <span className="text-[#5f6368]">
                  ,{" "}
                  {new Intl.DateTimeFormat("id-ID", {
                    year: "numeric",
                    month: "long",
                  }).format(new Date(resource.published_date))}
                </span>
              )}
            </div>

            {/* Statematik ala scholar: sitasi, versi, kutip, simpan */}
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
              {resource.citations > 0 && (
                <span className="text-[#1a0dab]">
                  Dirujuk {resource.citations} kali
                </span>
              )}
              {resource.versions_count > 0 && (
                <span className="text-[#1a0dab]">
                  {resource.versions_count} versi
                </span>
              )}
              <button type="button" className="flex cursor-pointer items-center gap-1 text-[#1a0dab] hover:underline">
                <Star className="h-3.5 w-3.5" />
                Simpan
              </button>
              <button type="button" className="flex cursor-pointer items-center gap-1 text-[#1a0dab] hover:underline">
                <Quote className="h-3.5 w-3.5" />
                Kutip
              </button>
            </div>

            <hr className="my-6 border-[#ebebeb]" />

            {/* Akses artikel asli */}
            {(doiLink(resource) || resource.source_url) && (
              <div className="space-y-2 text-sm">
                <h2 className="font-medium text-[#202124]">Akses artikel</h2>
                {doiLink(resource) && (
                  <p className="text-[#1a0dab]">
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
                  <p className="text-[#1a0dab]">
                    <a
                      href={resource.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {domainOf(resource)}
                      <span className="sr-only">— buka sumber asli artikel</span>
                    </a>
                  </p>
                )}
              </div>
            )}

            {resource.summary && (
              <>
                <hr className="my-6 border-[#ebebeb]" />
                <section className="space-y-2">
                  <h2 className="font-medium text-[#202124]">Abstrak</h2>
                  <p className="text-[15px] leading-relaxed text-[#4d5156]">
                    {resource.summary}
                  </p>
                </section>
              </>
            )}

            {resource.topic && (
              <p className="mt-8 inline-block rounded-full bg-[#1a73e8]/10 px-3 py-1 text-xs font-medium text-[#1a73e8]">
                {resource.topic.name}
              </p>
            )}
          </article>
        )}
      </div>
    </div>
  )
}
