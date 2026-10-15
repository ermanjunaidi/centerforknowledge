import { useCallback, useEffect, useRef, useState } from "react"
import { Link } from "react-router"
import { Loader2, Menu, Search, X } from "lucide-react"
import logocki from "@/assets/ckigroup.svg"
import { useAuth } from "@/context/auth-context"
import { ApiError, siteApi } from "@/lib/api"
import type { Initiative, Resource, ResourceType, SiteBundle, Topic } from "@/lib/types"

// Landing page konten sepenuhnya datang dari database via GET /api/site
// (site_settings copy + content catalog topics/initiatives/resources/regions).
// Dulu data di-hardcode di src/data/wriData.ts; sekarang database adalah
// satu-satunya sumber — rubah lewat admin Content atau SQL untuk update.

// Palette extracted from the live CKI site + "halaman depan" design mockup.
// Colors used inline: olive dark #303e2c, gold #bdbd45, deep olive #7c6d2a,
// muted olive #8f8e6d, cream #f4f0e4, ink #1a1a1a, footer #303030.
// Item navbar utama taut ke halaman masing-masing (placeholder sementara).

const RESOURCE_TYPE_LABELS: Partial<Record<ResourceType, string>> = {
  insights: "Insights",
  research: "Research",
  technical_perspectives: "Technical Perspectives",
}

function fmtDateId(input: string | null): string {
  if (!input) return ""
  const d = new Date(input)
  if (Number.isNaN(d.valueOf())) return ""
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d)
}

function tileTopics(topics: Topic[]): Topic[] {
  return topics.filter((t) => t.display === "tile")
}

function linkTopics(topics: Topic[]): Topic[] {
  return topics.filter((t) => t.display === "link")
}

function projectDescription(item: Initiative): string {
  return item.tagline
}

function resourceLabel(item: Resource): string {
  return RESOURCE_TYPE_LABELS[item.resource_type] ?? item.resource_type
}

function Logo({ white = false, siteName }: { white?: boolean; siteName: string }) {
  return (
    <div className="flex cursor-default items-center gap-2">
      <img
        src={logocki}
        alt={siteName}
        className={white
          ? "h-20 w-auto rounded-sm bg-white p-1"
          : "h-16 w-auto"}
      />
      <div className="flex flex-col items-start leading-tight text-left">
        <span
          className={
            white
              ? "text-[11px] font-bold uppercase tracking-[0.08em] text-white"
              : "text-[11px] font-bold uppercase tracking-[0.08em] text-[#7c6d2a]"
          }
        >
          Center For Knowledge
        </span>
        <span
          className={
            white
              ? "text-[10px] font-semibold uppercase tracking-[0.12em] text-[#d8d5c8]"
              : "text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8f8e6d]"
          }
        >
          Indonesia
        </span>
      </div>
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-bold uppercase tracking-[0.14em] text-[#7c6d2a] sm:text-xl">
      <span className="h-px w-8 bg-[#bdbd45]" />
      {children}
    </h2>
  )
}

function LandingSkeleton() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-white text-[#7c6d2a]">
      <Loader2 className="h-7 w-7 animate-spin" />
      <p className="text-sm font-semibold uppercase tracking-[0.14em]">
        Memuat konten…
      </p>
    </div>
  )
}

function LandingError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-white px-6 text-center text-[#1a1a1a]">
      <h1 className="text-lg font-bold text-[#7c6d2a]">Konten tidak dapat dimuat</h1>
      <p className="max-w-md text-sm text-[#4a4a4a]">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="cursor-pointer rounded-sm border border-[#7c6d2a] px-4 py-2 text-sm font-bold text-[#7c6d2a] hover:bg-[#7c6d2a] hover:text-white"
      >
        Coba lagi
      </button>
    </div>
  )
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [bundle, setBundle] = useState<SiteBundle | null>(null)
  const [error, setError] = useState<string | null>(null)
  const bundleRef = useRef<SiteBundle | null>(null)

  const load = useCallback(() => {
    siteApi
      .get()
      .then((b) => {
        bundleRef.current = b
        setBundle(b)
      })
      .catch((e: unknown) => {
        // Gagal refetch saat konten lama sudah tampil → biarkan konten lama,
        // jangan ganti halaman dengan error.
        if (!bundleRef.current) {
          setError(
            e instanceof ApiError
              ? `${e.message} (HTTP ${e.status})`
              : "Gagal terhubung ke server konten.",
          )
        }
      })
  }, [])

  useEffect(() => {
    load()
    // Konten yang baru diedit/ditambahkan lewat admin langsung tampil saat
    // tab landing dibuka lagi (fallback kalau reload manual terlewat).
    const onVisible = () => {
      if (document.visibilityState === "visible") load()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [load])

  if (error) {
    return <LandingError message={error} onRetry={load} />
  }
  if (!bundle) {
    return <LandingSkeleton />
  }

  const settings = bundle.settings
  const site = settings.site
  const donate = settings["nav.donate"]
  const whatWeDo = settings["home.what_we_do"]
  const projectsIntro = settings["home.projects_intro"]
  const globalReach = settings["home.global_reach"]
  const howYouCanHelp = settings["home.how_you_can_help"]
  const stayInformed = settings["home.stay_informed"]
  const footer = settings.footer

  return (
    <div className="flex min-h-svh flex-col bg-white font-sans text-[#1a1a1a] antialiased">
            {/* ── Header. Hidden on phones
          where those links live in the hamburger menu. */}


      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-[#e5e0d2] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[96px] max-w-[1390px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Logo siteName={site.name} />

          <nav className="hidden items-center gap-7 xl:flex">
            {(settings["nav.primary"] ?? []).map((item) => (
              <Link
                key={item.label}
                to={item.href}
                className="text-[15px] font-semibold text-[#4a4a4a] transition-colors hover:text-[#7c6d2a]"
              >
                {item.label}
              </Link>
            ))}
            <span className="h-5 w-px bg-[#e5e0d2]" />
            {(settings["nav.secondary"] ?? []).map((item) => (
              <Link
                key={item.label}
                to={item.href}
                className="text-[15px] font-semibold text-[#4a4a4a] transition-colors hover:text-[#7c6d2a]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Search"
              onClick={() => setSearchOpen(!searchOpen)}
              className="hidden h-10 w-10 cursor-pointer items-center justify-center text-[#4a4a4a] hover:text-[#7c6d2a] lg:flex"
            >
              <Search className="h-5 w-5" />
            </button>
            {isAuthenticated ? (
              <Link
                to="/admin"
                className="hidden rounded-sm border border-[#7c6d2a] px-4 py-2 text-sm font-bold text-[#7c6d2a] transition-colors hover:bg-[#7c6d2a] hover:text-white lg:inline-block"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden text-sm font-bold text-[#7c6d2a] transition-colors hover:text-[#1a1a1a] lg:inline-block"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="hidden rounded-sm border border-[#bdbd45] bg-[#bdbd45]/10 px-4 py-2 text-sm font-bold text-[#7c6d2a] transition-colors hover:bg-[#bdbd45]/25 lg:inline-block"
                >
                  Get Started
                </Link>
              </>
            )}
            <span className="hidden cursor-default rounded-sm bg-[#7c6d2a] px-4 py-2 text-sm font-bold text-white lg:inline-block">
              {donate.label}
            </span>
            <button
              type="button"
              className="-mr-2 cursor-pointer rounded-sm p-2 transition-colors hover:bg-[#f4f0e4] xl:hidden"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {searchOpen && (
          <div className="border-t border-[#e5e0d2] bg-white">
            <div className="mx-auto flex max-w-[1390px] items-center gap-3 px-4 py-4 sm:px-6 lg:px-8">
              <Search className="h-5 w-5 text-[#8f8e6d]" />
              <input
                type="search"
                placeholder="Search…"
                className="flex-1 bg-transparent text-base outline-none placeholder:text-[#b8b5a6]"
                autoFocus
              />
            </div>
          </div>
        )}

        {mobileOpen && (
          <div className="border-t border-[#e5e0d2] bg-white px-4 py-4 xl:hidden">
            <div className="flex cursor-default flex-col gap-3">
              {(settings["nav.primary"] ?? []).map((item) => (
                <Link
                  key={item.label}
                  to={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-semibold text-[#1a1a1a]"
                >
                  {item.label}
                </Link>
              ))}
              {(settings["nav.secondary"] ?? []).map((item) => (
                <Link
                  key={item.label}
                  to={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-semibold text-[#4a4a4a]"
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-2 flex flex-col gap-2 border-t border-[#e5e0d2] pt-3">
                
              <div className="flex gap-2 border-t border-[#e5e0d2] pt-3">
                {isAuthenticated ? (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-sm bg-[#7c6d2a] px-4 py-2 text-center text-sm font-bold text-white"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-sm border border-[#7c6d2a] px-4 py-2 text-center text-sm font-bold text-[#7c6d2a]"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 rounded-sm bg-[#7c6d2a] px-4 py-2 text-center text-sm font-bold text-white"
                    >
                      Get Started
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ── Hero — putih sesuai mockup (bukan pita krem) ────────── */}
      <section className="bg-white">
        <div className="mx-auto max-w-[1390px] px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#7c6d2a]">
            {site.heroIntro}
          </p>
          <h1 className="mt-4 max-w-3xl font-serif text-3xl font-semibold leading-tight text-[#1a1a1a] sm:text-4xl lg:text-[2.75rem]">
            {site.heroTitleStart}
            <span className="text-[#7c6d2a]">{site.heroTitleLink}</span>
            {site.heroTitleEnd}
          </h1>
        </div>
      </section>

      {/* ── What We Do + Topics ────────────────────────────────── */}
      <section id="topics" className="mx-auto max-w-[1390px] px-4 py-14 sm:px-6 lg:px-8">
        <SectionLabel>Apa Yang Kita Lakukan</SectionLabel>
        <p className="mt-5 max-w-4xl text-lg leading-relaxed text-[#4a4a4a] sm:text-xl">
          {whatWeDo}
        </p>
        <div className="mt-8 grid cursor-default grid-cols-1 gap-4 sm:grid-cols-3">
          {tileTopics(bundle.topics ?? []).map((topic) => (
            <div
              key={topic.name}
              className="relative flex h-52 flex-col justify-end overflow-hidden rounded-md bg-[#f4f0e4]"
            >
              {topic.image ? (
                <img
                  src={topic.image}
                  alt={topic.alt}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
              <span className="relative p-4 text-lg font-bold text-white">
                {topic.name}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-5 flex cursor-default flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#e5e0d2] pt-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#8f8e6d]">
            Other Topics
          </span>
          {linkTopics(bundle.topics ?? []).map((topic) => (
            <span
              key={topic.name}
              className="text-sm font-semibold text-[#7c6d2a]"
            >
              {topic.name}
            </span>
          ))}
        </div>
      </section>

      {/* ── Projects ───────────────────────────────────────────── */}
      <section id="initiatives" className="bg-[#f4f0e4]">
        <div className="mx-auto max-w-[1390px] px-4 py-14 sm:px-6 lg:px-8">
          <SectionLabel>Program &amp; Inisiatif</SectionLabel>
          <p className="mt-5 max-w-4xl text-lg font-medium leading-relaxed text-[#4a4a4a] sm:text-xl">
            {projectsIntro}
          </p>
          <div className="mt-8 grid cursor-default gap-6 sm:grid-cols-2">
            {(bundle.initiatives ?? []).map((item) => (
              <div
                key={item.title}
                className="flex flex-col overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-[#e5e0d2]"
              >
                <div className="overflow-hidden">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.alt}
                      loading="lazy"
                      className="h-44 w-full object-cover sm:h-48"
                    />
                  ) : (
                    <div className="flex h-44 w-full items-center justify-center bg-[#f4f0e4] sm:h-48">
                      <span className="text-2xl font-bold uppercase tracking-[0.2em] text-[#bdbd45]">
                        CKI
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-bold leading-snug text-[#1a1a1a]">
                    {item.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4a4a4a]">
                    {projectDescription(item)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Global Reach ───────────────────────────────────────── */}
      <section id="regions" className="mx-auto max-w-[1390px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <SectionLabel>{globalReach.title}</SectionLabel>
            <p className="mt-4 text-[15px] leading-relaxed text-[#4a4a4a]">
              {globalReach.intro}
            </p>
            <div className="mt-6 flex cursor-default flex-wrap gap-2.5">
              {(bundle.regions ?? []).map((region) => (
                <span
                  key={region.name}
                  className="rounded-full border border-[#7c6d2a] px-4 py-1.5 text-sm font-semibold text-[#7c6d2a]"
                >
                  {region.name}
                </span>
              ))}
            </div>
          </div>
          <div className="overflow-hidden rounded-lg bg-[#f4f0e4] p-4 ring-1 ring-[#e5e0d2] sm:p-6">
            <img
              src={globalReach.mapImage}
              alt={globalReach.mapAlt}
              className="h-auto w-full"
            />
          </div>
        </div>
      </section>

      {/* ── Resources ──────────────────────────────────────────── */}
      <section id="insights" className="bg-[#f4f0e4]">
        <div className="mx-auto max-w-[1390px] px-4 py-14 sm:px-6 lg:px-8">
          <SectionLabel>Sumber Daya</SectionLabel>
          <div className="mt-6 grid cursor-default gap-5 md:grid-cols-3">
            {(bundle.resources ?? []).slice(0, 3).map((item) => (
              <div
                key={item.title}
                className="flex flex-col rounded-lg bg-white p-5 shadow-sm ring-1 ring-[#e5e0d2]"
              >
                {item.topic?.name ? (
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7c6d2a]">
                    {item.topic.name}
                  </span>
                ) : null}
                <h3 className="mt-3 flex-1 text-base font-bold leading-snug text-[#1a1a1a]">
                  {item.title}
                </h3>
                <div className="mt-4 flex items-center gap-2 text-xs text-[#8f8e6d]">
                  <span className="font-semibold text-[#7c6d2a]">
                    {resourceLabel(item)}
                  </span>
                  <span>·</span>
                  <span>{fmtDateId(item.published_date)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer top: How You Can Help + Stay Informed ───────── */}
      <footer className="bg-[#303030] text-white">
        <div className="mx-auto max-w-[1390px] px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 border-b border-white/10 py-14 lg:grid-cols-2">
            <div>
              <h3 className="text-xl font-bold uppercase tracking-wider text-[#bdbd45]">
                {howYouCanHelp.title}
              </h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">
                {howYouCanHelp.description}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {howYouCanHelp.ctaHref ? (
                  <a
                    href={howYouCanHelp.ctaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cursor-default rounded-sm bg-[#bdbd45] px-5 py-2.5 text-sm font-bold text-[#1a1a1a] hover:bg-[#d2d25e] hover:underline"
                  >
                    {howYouCanHelp.cta}
                  </a>
                ) : (
                  <span className="cursor-default rounded-sm bg-[#bdbd45] px-5 py-2.5 text-sm font-bold text-[#1a1a1a]">
                    {howYouCanHelp.cta}
                  </span>
                )}
                {howYouCanHelp.secondaryHref ? (
                  <Link
                    to={howYouCanHelp.secondaryHref}
                    className="cursor-default rounded-sm border border-white/50 px-5 py-2.5 text-sm font-bold text-white hover:bg-white/10 hover:underline"
                  >
                    {howYouCanHelp.secondary}
                  </Link>
                ) : (
                  <span className="cursor-default rounded-sm border border-white/50 px-5 py-2.5 text-sm font-bold text-white">
                    {howYouCanHelp.secondary}
                  </span>
                )}
              </div>
            </div>
            <div>
              <h3 className="text-xl font-bold uppercase tracking-wider text-[#bdbd45]">
                {stayInformed.title}
              </h3>
              <form
                className="mt-6 flex flex-col gap-3 sm:flex-row"
                onSubmit={(e) => e.preventDefault()}
              >
                <input
                  type="email"
                  required
                  placeholder="Email"
                  aria-label="Email"
                  className="h-11 flex-1 rounded-sm border-0 bg-white/10 px-4 text-sm text-white outline-none ring-1 ring-white/30 placeholder:text-white/50 focus:ring-2 focus:ring-[#bdbd45]"
                />
                <button
                  type="submit"
                  className="h-11 cursor-pointer rounded-sm bg-[#bdbd45] px-6 text-sm font-bold text-[#1a1a1a] transition-colors hover:bg-[#d2d25e]"
                >
                  {stayInformed.submit}
                </button>
              </form>
            </div>
          </div>

          <div className="grid cursor-default gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                Main
              </h4>
              <ul className="mt-4 space-y-2">
                {(footer.main ?? []).map((link) => (
                  <li key={link.label}>
                    {link.href ? (
                      <Link
                        to={link.href}
                        className="text-sm text-white/80 hover:text-white hover:underline"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <span className="text-sm text-white/80">{link.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                Our Work
              </h4>
              {footer.ourWork?.href ? (
                <Link
                  to={footer.ourWork.href}
                  className="mt-4 inline-block text-sm font-semibold text-white/80 hover:text-white hover:underline"
                >
                  {footer.ourWork.label}
                </Link>
              ) : (
                <p className="mt-4 text-sm font-semibold text-white/80">
                  {footer.ourWork?.label}
                </p>
              )}
              <ul className="mt-3 space-y-2">
                {(footer.regions ?? []).map((link) => (
                  <li key={link.label}>
                    {link.href ? (
                      <Link
                        to={link.href}
                        className="text-sm text-white/80 hover:text-white hover:underline"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <span className="text-sm text-white/80">{link.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                Topics &amp; Centers
              </h4>
              <ul className="mt-4 space-y-2">
                {(footer.topics ?? []).map((link) => (
                  <li key={link.label}>
                    {link.href ? (
                      <Link
                        to={link.href}
                        className="text-sm text-white/80 hover:text-white hover:underline"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <span className="text-sm text-white/80">{link.label}</span>
                    )}
                  </li>
                ))}
              </ul>
              <ul className="mt-4 space-y-2 border-t border-white/10 pt-4">
                {(footer.centers ?? []).map((link) => (
                  <li key={link.label}>
                    {link.href ? (
                      <Link
                        to={link.href}
                        className="text-sm text-white/80 hover:text-white hover:underline"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <span className="text-sm text-white/80">{link.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                International Websites
              </h4>
              <ul className="mt-4 space-y-2">
                {(footer.offices ?? []).map((link) => (
                  <li key={link.label}>
                    {link.href ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-white/80 hover:text-white hover:underline"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <span className="text-sm text-white/80">{link.label}</span>
                    )}
                  </li>
                ))}
              </ul>
              <h4 className="mt-8 text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                Additional
              </h4>
              <ul className="mt-4 space-y-2">
                {(footer.additional ?? []).map((link) => (
                  <li key={link.label}>
                    {link.href ? (
                      <a
                        href={link.href}
                        target={link.cookie !== false ? "_blank" : undefined}
                        rel="noopener noreferrer"
                        className="text-sm text-white/80 hover:text-white hover:underline"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <span className="text-sm text-white/80">{link.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-6 border-t border-white/15 py-8 sm:flex-row">
            <Logo white siteName={site.name} />
            <p className="text-center text-xs text-white/60">
              © {new Date().getFullYear()} {site.copyright}. All rights
              reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
