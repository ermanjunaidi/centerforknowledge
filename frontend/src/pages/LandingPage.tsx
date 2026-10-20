import { useCallback, useEffect, useRef, useState } from "react"
import { Link, useNavigate } from "react-router"
import { ArrowRight, Loader2, Menu, Search, X } from "lucide-react"
import logocki from "@/assets/logocki.jpeg"
import { useAuth } from "@/context/auth-context"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import { useI18n } from "@/i18n/i18n-context"
import { ApiError, siteApi } from "@/lib/api"
import type { NavLinkItem, Resource, ResourceType, SiteBundle } from "@/lib/types"
import { cn } from "@/lib/utils"
import { GEAR_PATH } from "./landingIcons"
import "./landing-fonts.css"

// Landing page konten sepenuhnya datang dari database via GET /api/site
// (site_settings copy + content catalog topics/initiatives/resources/regions).
// Tampilan ditulis dengan Tailwind (token warna/font CKI di index.css).

const RESOURCE_TYPE_LABELS: Partial<Record<ResourceType, string>> = {
  insights: "Insights",
  research: "Research",
  technical_perspectives: "Technical Perspectives",
}

const HOW_YOU_CAN_HELP_FALLBACK = {
  title: "How You Can Help",
  description:
    "CKI relies on the generosity of donors like you to turn research into action. You can support our work by making a gift today or exploring other ways to give.",
}

// Lebar konten + padding samping yang sama untuk setiap seksi.
const CONTAINER = "mx-auto w-full max-w-[1390px] px-5 md:px-12"
// Judul seksi dengan garis tebal di atasnya.
const SECTION_TITLE = "border-t-[5px] border-cki-ink pt-6 font-archivo text-[1.375rem] font-bold leading-tight"
// Paragraf intro besar (What We Do, Program, Wilayah Kerja).
const INTRO = "font-archivo text-xl leading-[1.55] font-light lg:text-2xl lg:leading-normal"
const BUTTON_SMALL =
  "inline-block border-2 border-cki-gold px-4 py-2 font-archivo-cond text-[13px] font-bold text-cki-ink transition-colors hover:bg-cki-gold"

function fmtDate(input: string | null, locale: string): string {
  if (!input) return ""
  const d = new Date(input)
  if (Number.isNaN(d.valueOf())) return ""
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d)
}

function resourceLabel(item: Resource): string {
  return RESOURCE_TYPE_LABELS[item.resource_type] ?? item.resource_type
}

// Halaman /research/:slug menampilkan resource tipe apa pun.
function resourceHref(item: Resource): string | null {
  return item.slug ? `/research/${item.slug}` : null
}

function isExternal(url: string | null | undefined): boolean {
  return !!url && /^https?:\/\//i.test(url)
}

// Link internal lewat react-router, eksternal / tanpa href pakai <a> biasa.
function SiteLink({
  href,
  className,
  children,
  onClick,
}: {
  href?: string | null
  className?: string
  children: React.ReactNode
  onClick?: () => void
}) {
  if (href && href.startsWith("/") && !href.startsWith("/api/")) {
    return (
      <Link to={href} className={className} onClick={onClick}>
        {children}
      </Link>
    )
  }
  return (
    <a
      href={href || undefined}
      className={className}
      onClick={onClick}
      target={href ? "_blank" : undefined}
      rel={href ? "noopener noreferrer" : undefined}
    >
      {children}
    </a>
  )
}

function Logo({ siteName, inverted = false }: { siteName: string; inverted?: boolean }) {
  return (
    <Link to="/" rel="home" className="inline-flex min-w-0 shrink items-center gap-2 sm:gap-3">
      <img className="h-8 w-auto sm:h-9" src={logocki} alt={siteName} />
      <span className="flex flex-col font-archivo-cond text-[13px] leading-[1.15] font-bold tracking-[0.02em] uppercase sm:text-base">
        <span className={inverted ? "text-white" : "text-cki-ink"}>Center for Knowledge</span>
        <span className={inverted ? "text-white" : "text-cki-ink"}>Indonesia</span>
      </span>
    </Link>
  )
}

function IconButton({
  label,
  title,
  onClick,
  children,
  className,
}: {
  label: string
  title?: string
  onClick: () => void
  children: React.ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title}
      onClick={onClick}
      className={cn(
        "grid size-9 cursor-pointer place-items-center sm:size-10 text-cki-ink transition-colors hover:text-cki-green",
        className,
      )}
    >
      {children}
    </button>
  )
}

function GearIcon() {
  return (
    <svg width="22" height="24" viewBox="0 0 22 24" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2" transform="translate(1.018833, 1)">
        <path d={GEAR_PATH} />
      </g>
    </svg>
  )
}

function LandingSkeleton() {
  const { t } = useI18n()
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-white text-[#7c6d2a]">
      <Loader2 className="h-7 w-7 animate-spin" />
      <p className="text-sm font-semibold uppercase tracking-[0.14em]">
        {t("Loading content…")}
      </p>
    </div>
  )
}

function LandingError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useI18n()
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-white px-6 text-center text-[#1a1a1a]">
      <h1 className="text-lg font-bold text-[#7c6d2a]">{t("Content could not be loaded")}</h1>
      <p className="max-w-md text-sm text-[#4a4a4a]">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="cursor-pointer rounded-sm border border-[#7c6d2a] px-4 py-2 text-sm font-bold text-[#7c6d2a] hover:bg-[#7c6d2a] hover:text-white"
      >
        {t("Try again")}
      </button>
    </div>
  )
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth()
  const { lang, locale, t } = useI18n()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [bundle, setBundle] = useState<SiteBundle | null>(null)
  const [error, setError] = useState<string | null>(null)
  const bundleRef = useRef<SiteBundle | null>(null)
  // Header diringkas (lebih pendek + garis bawah) saat halaman di-scroll.
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // Menu hamburger menutupi seluruh layar: kunci scroll halaman di belakangnya.
  useEffect(() => {
    if (!mobileOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [mobileOpen])

  // Hanya respons request terakhir yang dipakai: ganti bahasa cepat (EN→ID)
  // tidak boleh tertimpa respons bahasa lama yang datang belakangan.
  const requestRef = useRef(0)
  const load = useCallback(() => {
    const requestID = ++requestRef.current
    siteApi
      .get(lang)
      .then((b) => {
        if (requestID !== requestRef.current) return
        bundleRef.current = b
        setBundle(b)
      })
      .catch((e: unknown) => {
        if (requestID !== requestRef.current) return
        // Gagal refetch saat konten lama sudah tampil → biarkan konten lama,
        // jangan ganti halaman dengan error.
        if (!bundleRef.current) {
          setError(
            e instanceof ApiError
              ? `${e.message} (HTTP ${e.status})`
              : t("Could not connect to the content server."),
          )
        }
      })
  }, [lang, t])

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
  const navPrimary = settings["nav.primary"] ?? []
  const navSecondary = settings["nav.secondary"] ?? []
  // Tombol tanpa link disembunyikan (kosongkan link di Admin → Settings).
  const donate = settings["nav.donate"]?.href ? settings["nav.donate"] : null
  const filterTopics = settings["nav.filter_topics"] ?? []
  const whatWeDo = settings["home.what_we_do"]
  const projectsIntro = settings["home.projects_intro"]
  const globalReach = settings["home.global_reach"]
  const howYouCanHelp = settings["home.how_you_can_help"]
  const stayInformed = settings["home.stay_informed"]
  const footer = settings.footer
  const topics = bundle.topics ?? []
  const tileTopics = topics.filter((t) => t.display === "tile")
  const linkTopics = topics.filter((t) => t.display === "link")
  const resources = bundle.resources ?? []
  const heroFeatured = resources.filter((r) => r.featured).slice(0, 2)
  const ourWorkGroups: [string, NavLinkItem[]][] = [
    [t("Regions"), footer.regions ?? []],
    [t("Topics"), footer.topics ?? []],
    [t("Centers"), footer.centers ?? []],
  ]
  // Nav sekunder di header hanya muat dua item, jadi link akun
  // (Sign In / Dashboard) tampil di menu hamburger.
  const authLinks: NavLinkItem[] = isAuthenticated
    ? [{ label: t("Dashboard"), href: "/admin" }]
    : [
        { label: t("Sign In"), href: "/login" },
        { label: t("Get Started"), href: "/register" },
      ]
  const closeMenu = () => setMobileOpen(false)

  return (
    <div className="min-h-svh bg-white font-archivo text-cki-ink antialiased">
      {/* ── Header ─────────────────────────────────────────────── */}
      <header
        className={cn(
          "sticky top-0 z-40 bg-white transition-[height,box-shadow]",
          scrolled && "shadow-[0_1px_0_var(--color-cki-line)]",
        )}
      >
        <div
          className={cn(
            CONTAINER,
            "flex items-center gap-3 transition-[height] md:gap-6",
            scrolled ? "h-16" : "h-[72px] md:h-24",
          )}
        >
          <Logo siteName={site.name} />
          <nav aria-label={t("Main navigation")} className="hidden lg:block">
            <ul className="flex items-center gap-5">
              {navPrimary.map((item) => (
                <li key={item.label}>
                  <SiteLink
                    href={item.href}
                    className="font-archivo-cond text-[15px] font-bold tracking-[0.08em] uppercase hover:text-cki-green"
                  >
                    {item.label}
                  </SiteLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex shrink-0 items-center md:gap-2">
            <nav aria-label={t("Secondary navigation")} className="mr-3 hidden lg:block">
              <ul className="flex items-center gap-6">
                {navSecondary.map((item) => (
                  <li key={item.label}>
                    <SiteLink href={item.href} className="text-[15px] font-bold hover:text-cki-green">
                      {item.label}
                    </SiteLink>
                  </li>
                ))}
              </ul>
            </nav>
            {donate ? (
              <SiteLink
                href={donate.href}
                className="mr-2 hidden bg-cki-gold px-4 py-2 font-archivo-cond text-sm font-bold uppercase hover:bg-cki-gold-light md:inline-block"
              >
                {donate.label}
              </SiteLink>
            ) : null}

            <LanguageSwitcher variant="landing" className="sm:mr-1" />

            <IconButton
              label={t("Toggle search menu")}
              title={t("Search")}
              onClick={() => {
                setSearchOpen(!searchOpen)
                setFilterOpen(false)
              }}
            >
              <Search className="size-[22px]" strokeWidth={2.25} />
            </IconButton>

            {filterTopics.length > 0 ? (
              <IconButton
                label={t("Toggle filter menu")}
                title={t("Filter by topic")}
                onClick={() => {
                  setFilterOpen(!filterOpen)
                  setSearchOpen(false)
                }}
              >
                <GearIcon />
              </IconButton>
            ) : null}

            <IconButton label={t("Open menu")} title={t("Menu")} onClick={() => setMobileOpen(true)}>
              <Menu className="size-7" strokeWidth={2} />
            </IconButton>
          </div>
        </div>

        {/* ── Search / filter tray ────────────────────────────── */}
        {searchOpen || filterOpen ? (
          <div className="relative bg-cki-ink text-white">
            <div className={cn(CONTAINER, "py-10 md:py-14")}>
              {filterOpen ? (
                <>
                  <h2 className="font-archivo text-[1.75rem] font-bold">
                    {t("Filter Your Site Experience by Topic")}
                  </h2>
                  <p className="mt-3 max-w-2xl text-white/80">
                    {t("Applying the filters below will filter all articles, data, insights and projects by the topic area you select.")}
                  </p>
                  <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {filterTopics.map((f) => (
                      <li key={f.label}>
                        <SiteLink href={f.href} className="text-xl font-bold hover:text-cki-gold">
                          {f.label}
                          <span className="sr-only"> — {t("filter site by {topic}", { topic: f.label })}</span>
                        </SiteLink>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <>
                  <h2 className="font-archivo text-[1.75rem] font-bold">{t("Search {site}", { site: site.name })}</h2>
                  <p className="mt-3 text-white/80">
                    {t("Not sure where to find something? Search all of the site's content.")}
                  </p>
                  <form
                    className="mt-6 flex max-w-3xl border-b-2 border-white"
                    onSubmit={(e) => {
                      e.preventDefault()
                      // Pencarian diteruskan ke halaman Research (?q= mengisi kotak cari di sana).
                      const q = String(new FormData(e.currentTarget).get("keys") ?? "").trim()
                      navigate(q ? `/research?q=${encodeURIComponent(q)}` : "/research")
                    }}
                  >
                    <input
                      className="min-w-0 flex-1 bg-transparent py-3 text-xl text-white outline-none placeholder:text-white/50"
                      type="text"
                      name="keys"
                      aria-label={t("Search")}
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="cursor-pointer px-4 font-archivo-cond font-bold uppercase hover:text-cki-gold"
                    >
                      {t("Search")}
                    </button>
                  </form>
                </>
              )}
            </div>
            <IconButton
              label={filterOpen ? t("Close filter menu") : t("Close search menu")}
              onClick={() => {
                setFilterOpen(false)
                setSearchOpen(false)
              }}
              className="absolute top-4 right-4 text-white hover:text-cki-gold"
            >
              <X className="size-6" />
            </IconButton>
          </div>
        ) : null}
      </header>

      {/* ── Menu hamburger (layar penuh) ─────────────────────── */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-cki-ink text-white" role="dialog" aria-modal="true">
          <div className={cn(CONTAINER, "flex h-[72px] items-center gap-4 md:h-24")}>
            <Logo siteName={site.name} inverted />
            {donate ? (
              <SiteLink
                href={donate.href}
                className="ml-auto bg-cki-gold px-4 py-2 font-archivo-cond text-sm font-bold text-cki-ink uppercase"
              >
                {donate.label}
              </SiteLink>
            ) : null}
            <IconButton
              label={t("Close menu")}
              onClick={closeMenu}
              className={cn("text-white hover:text-cki-gold", !donate && "ml-auto")}
            >
              <X className="size-7" />
            </IconButton>
          </div>
          <div className={cn(CONTAINER, "grid gap-10 py-8 md:grid-cols-3")}>
            <nav aria-label={t("Quick Links")}>
              <p className="mb-3 font-archivo-cond text-sm font-bold tracking-[0.08em] text-white/60 uppercase">
                {t("Quick Links")}
              </p>
              <ul className="space-y-3">
                {[...authLinks, ...(settings["nav.quick"] ?? [])].map((item) => (
                  <li key={item.label}>
                    <SiteLink
                      href={item.href}
                      onClick={closeMenu}
                      className={
                        item.button
                          ? "inline-block border-2 border-cki-gold px-4 py-2 font-archivo-cond text-sm font-bold hover:bg-cki-gold hover:text-cki-ink"
                          : "text-lg hover:text-cki-gold"
                      }
                    >
                      {item.label}
                    </SiteLink>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label={t("Main navigation")}>
              <ul className="space-y-3">
                {[...navPrimary, ...navSecondary].map((item) => (
                  <li key={item.label}>
                    <SiteLink href={item.href} onClick={closeMenu} className="text-2xl font-bold hover:text-cki-gold">
                      {item.label}
                    </SiteLink>
                  </li>
                ))}
              </ul>
            </nav>

            {footer.ourWork ? (
              <nav aria-label={t("Our Work")}>
                <SiteLink
                  href={footer.ourWork.href}
                  onClick={closeMenu}
                  className="text-2xl font-bold hover:text-cki-gold"
                >
                  {footer.ourWork.label}
                </SiteLink>
                {ourWorkGroups
                  .filter(([, items]) => items.length > 0)
                  .map(([group, items]) => (
                    <div key={group} className="mt-5">
                      <p className="mb-2 font-archivo-cond text-sm font-bold tracking-[0.08em] text-white/60 uppercase">
                        {group}
                      </p>
                      <ul className="space-y-2">
                        {items.map((item) => (
                          <li key={item.label}>
                            <SiteLink href={item.href} onClick={closeMenu} className="hover:text-cki-gold">
                              {item.label}
                            </SiteLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
              </nav>
            ) : null}
          </div>
        </div>
      ) : null}

      <main id="main-content">
        {/* ── Hero ────────────────────────────────────────────── */}
        <section className={cn(CONTAINER, "pt-12 pb-16 md:pt-24 md:pb-24")}>
          <p className="font-caslon text-xl italic md:text-2xl">{site.heroIntro}</p>
          <h1 className="mt-4 mb-10 max-w-[44rem] font-archivo text-[2rem] leading-[1.1] font-bold tracking-[-0.01em] sm:text-[2.375rem] md:mb-12 md:text-[2.75rem]">
            {site.heroTitleStart}
            <Link to="/research" className="text-cki-green hover:underline">
              {site.heroTitleLink}
            </Link>
            {site.heroTitleEnd}
          </h1>
          <div className="grid max-w-[44rem] gap-6 sm:grid-cols-2 sm:gap-12">
            {(heroFeatured.length > 0 ? heroFeatured : [null, null]).map((item, i) => (
              <div key={item?.id ?? `empty-${i}`} className="border-t border-cki-gray/60 pt-4">
                <p className="font-caslon text-sm">{item ? t(resourceLabel(item)) : null}</p>
                <h3 className="mt-1.5 text-lg leading-snug font-bold">
                  {item ? (
                    <SiteLink href={resourceHref(item)} className="hover:text-cki-green">
                      {item.title}
                    </SiteLink>
                  ) : null}
                </h3>
              </div>
            ))}
          </div>
        </section>

        {/* ── What We Do + Topics ─────────────────────────────── */}
        <section id="topics" className={cn(CONTAINER, "grid gap-8 pb-20 md:grid-cols-[1fr_3fr] md:gap-12")}>
          <h2 className={cn(SECTION_TITLE, "self-start")}>{t("What We Do")}</h2>
          <div>
            <p className={INTRO}>{whatWeDo}</p>
            <div className="mt-10 grid grid-cols-2 gap-5 lg:grid-cols-4">
              {tileTopics.map((topic) => (
                <Link key={topic.id} to="/research" className="group relative block aspect-[240/220] bg-cki-line">
                  {topic.image ? (
                    <img
                      loading="lazy"
                      src={topic.image}
                      width="240"
                      height="220"
                      alt={topic.alt}
                      className="size-full object-cover"
                    />
                  ) : null}
                  <span className="absolute top-0 left-0 flex max-w-[calc(100%-12px)] items-center gap-2 bg-white py-2 pr-3 pl-1.5 text-[15px] leading-tight font-bold sm:text-[1.0625rem] md:text-lg">
                    {topic.name}
                    <ArrowRight className="size-4 shrink-0 text-cki-gold transition-transform group-hover:translate-x-0.5" strokeWidth={2.5} />
                  </span>
                </Link>
              ))}
              {linkTopics.length > 0 ? (
                <div className="flex flex-col bg-cki-gold lg:aspect-[240/220]">
                  <h3 className="flex items-center gap-2 self-start bg-white py-2 pr-3 pl-1.5 text-[1.0625rem] leading-tight font-bold md:text-lg">
                    {t("Other Topics")}
                    <ArrowRight className="size-4 text-cki-gold" strokeWidth={2.5} />
                  </h3>
                  <ul className="mt-auto space-y-1.5 p-4 pt-5">
                    {linkTopics.map((topic) => (
                      <li key={topic.id}>
                        <Link to="/research" className="font-archivo-cond text-[13px] font-bold uppercase hover:underline">
                          {topic.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {/* ── Projects ────────────────────────────────────────── */}
        <section id="initiatives" className={cn(CONTAINER, "pb-20")}>
          <p className={cn(INTRO, "border-t-[5px] border-cki-ink pt-6")}>{projectsIntro}</p>
          <ul className="mt-6 grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {(bundle.initiatives ?? []).map((p) => (
              <li key={p.id} className="flex flex-col">
                <div className="aspect-[463/330] bg-cki-line">
                  {p.image ? (
                    <img
                      loading="lazy"
                      src={p.image}
                      width="463"
                      height="330"
                      alt={p.alt}
                      className="size-full object-cover"
                    />
                  ) : null}
                </div>
                <h3 className="mt-4 text-2xl leading-tight font-bold">
                  <Link to={`/initiatives/${p.slug}`} className="hover:text-cki-green">
                    {p.title}
                  </Link>
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-cki-ink/85">{p.tagline}</p>
                {/* Launch Platform hanya untuk URL luar (field URL di Admin →
                    Content → Initiatives); Visit Project ke halaman detail program. */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {isExternal(p.url) ? (
                    <SiteLink href={p.url} className={cn(BUTTON_SMALL, "bg-cki-gold hover:bg-cki-gold-light")}>
                      {t("Launch Platform")}
                    </SiteLink>
                  ) : null}
                  <Link to={`/initiatives/${p.slug}`} className={BUTTON_SMALL}>
                    {t("Visit Project")}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Global Reach ────────────────────────────────────── */}
        <section id="regions" className={cn(CONTAINER, "pb-20")}>
          <h2 className={SECTION_TITLE}>{globalReach.title}</h2>
          <p className={cn(INTRO, "mt-5")}>{globalReach.intro}</p>
          {globalReach.mapImage ? (
            <img src={globalReach.mapImage} alt={globalReach.mapAlt} className="mt-8 w-full" />
          ) : null}
        </section>

        {/* ── Resources ───────────────────────────────────────── */}
        <section id="insights" className={cn(CONTAINER, "grid gap-8 pb-20 md:grid-cols-[1fr_3fr] md:gap-12")}>
          <h2 className={cn(SECTION_TITLE, "self-start")}>{t("Resources")}</h2>
          <ul className="grid gap-8 sm:grid-cols-3">
            {resources.slice(0, 3).map((item) => (
              <li key={item.id}>
                <p className="min-h-4 font-archivo-cond text-xs font-bold tracking-[0.08em] text-cki-green uppercase">
                  {item.topic?.name}
                </p>
                <h3 className="mt-2 text-lg leading-snug">
                  <SiteLink href={resourceHref(item)} className="hover:text-cki-green">
                    {item.title}
                  </SiteLink>
                </h3>
                <p className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="border border-cki-line px-1.5 py-0.5">{t(resourceLabel(item))}</span>
                  <span className="font-archivo-cond tracking-[0.06em] text-cki-gray uppercase">
                    {fmtDate(item.published_date, locale)}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      </main>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer className="bg-cki-ink text-white">
        <div className={cn(CONTAINER, "grid gap-12 py-14 md:grid-cols-2")}>
          <div>
            <h3 className="text-xl font-bold">{howYouCanHelp.title || t(HOW_YOU_CAN_HELP_FALLBACK.title)}</h3>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/85">
              {howYouCanHelp.description || t(HOW_YOU_CAN_HELP_FALLBACK.description)}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {howYouCanHelp.cta && howYouCanHelp.ctaHref ? (
                <SiteLink href={howYouCanHelp.ctaHref} className={cn(BUTTON_SMALL, "text-white hover:text-cki-ink")}>
                  {howYouCanHelp.cta}
                </SiteLink>
              ) : null}
              {howYouCanHelp.secondary && howYouCanHelp.secondaryHref ? (
                <SiteLink href={howYouCanHelp.secondaryHref} className={cn(BUTTON_SMALL, "text-white hover:text-cki-ink")}>
                  {howYouCanHelp.secondary}
                </SiteLink>
              ) : null}
            </div>
          </div>
          <div>
            <h2 className="text-xl font-bold">{stayInformed.title}</h2>
            <form className="mt-4" onSubmit={(e) => e.preventDefault()}>
              <label htmlFor="landing-email" className="sr-only">
                {t("Email")}
              </label>
              <input
                type="email"
                id="landing-email"
                name="email"
                maxLength={254}
                required
                placeholder={`${t("Email")} *`}
                className="w-full border border-white/70 bg-white px-3 py-2.5 text-cki-ink outline-none focus:border-cki-gold"
              />
              <button
                type="submit"
                className="mt-4 cursor-pointer bg-cki-gold px-5 py-2.5 font-archivo-cond text-sm font-bold text-cki-ink hover:bg-cki-gold-light"
              >
                {stayInformed.submit}
              </button>
            </form>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className={cn(CONTAINER, "grid gap-10 py-12 md:grid-cols-[auto_1fr_auto] md:gap-16")}>
            <Logo siteName={site.name} inverted />
            <div className="flex flex-wrap gap-x-16 gap-y-8">
              <nav aria-label={t("Footer menu")}>
                <ul className="space-y-2">
                  {(footer.main ?? []).map((item) => (
                    <li key={item.label}>
                      <SiteLink href={item.href} className="text-sm font-bold hover:text-cki-gold">
                        {item.label}
                      </SiteLink>
                    </li>
                  ))}
                </ul>
              </nav>
              {footer.ourWork ? (
                <nav aria-label={t("Our Work")}>
                  <SiteLink href={footer.ourWork.href} className="text-sm font-bold hover:text-cki-gold">
                    {footer.ourWork.label}
                  </SiteLink>
                  <p className="mt-3 text-sm text-white/50">{t("Regions")}</p>
                  <ul className="mt-1 space-y-1">
                    {(footer.regions ?? []).map((item) => (
                      <li key={item.label}>
                        <SiteLink href={item.href} className="text-sm hover:text-cki-gold">
                          {item.label}
                        </SiteLink>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : null}
            </div>
            <p className="text-xs text-white/60 md:text-right">
              &copy; {new Date().getFullYear()} {site.copyright}
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
