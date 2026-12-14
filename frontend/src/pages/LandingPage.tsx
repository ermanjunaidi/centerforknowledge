import { useCallback, useEffect, useRef, useState } from "react"
import { Link, useNavigate } from "react-router"
import { ArrowRight, CheckCircle2, Loader2, Mail, MapPin, Menu, Phone, Search, X } from "lucide-react"
import logocki from "@/assets/logocki.jpeg"
import { useAuth } from "@/context/auth-context"
import InitiativeMeta from "@/components/InitiativeMeta"
import { splitTagline, taglineLocations } from "@/lib/initiativeMeta"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import ThemeToggle from "@/components/ThemeToggle"
import { useI18n } from "@/i18n/i18n-context"
import { ApiError, siteApi, visitApi } from "@/lib/api"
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
// Tombol aksi (hero, kartu program, footer).
const BUTTON =
  "inline-flex items-center gap-2 border-2 border-cki-gold px-5 py-2.5 font-archivo-cond text-sm font-bold tracking-[0.02em] transition-colors hover:bg-cki-gold hover:text-cki-black"
// Satu gaya untuk semua menu utama di header.
const NAV_LINK = "font-archivo-cond text-[15px] font-bold tracking-[0.08em] uppercase hover:text-cki-green"
// Label kelompok kecil di footer & menu layar penuh.
const FOOTER_LABEL = "mb-3 font-archivo-cond text-xs font-bold tracking-[0.1em] text-white/60 uppercase"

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
  style,
  "aria-label": ariaLabel,
}: {
  href?: string | null
  className?: string
  children: React.ReactNode
  onClick?: () => void
  style?: React.CSSProperties
  "aria-label"?: string
}) {
  if (href && href.startsWith("/") && !href.startsWith("/api/")) {
    return (
      <Link to={href} className={className} onClick={onClick} style={style} aria-label={ariaLabel}>
        {children}
      </Link>
    )
  }
  // Anchor di halaman yang sama (#contact) dan mailto:/tel: tidak dibuka di tab baru.
  const external = !!href && /^https?:\/\//i.test(href)
  return (
    <a
      href={href || undefined}
      className={className}
      onClick={onClick}
      style={style}
      aria-label={ariaLabel}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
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
    <div className="flex min-h-svh flex-col items-center justify-center gap-3 bg-background text-site-olive">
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
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background px-6 text-center text-site-fg">
      <h1 className="text-lg font-bold text-site-olive">{t("Content could not be loaded")}</h1>
      <p className="max-w-md text-sm text-site-text">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="cursor-pointer rounded-sm border border-site-olive px-4 py-2 text-sm font-bold text-site-olive hover:bg-site-olive hover:text-site-on-olive"
      >
        {t("Try again")}
      </button>
    </div>
  )
}

// Titik wilayah program pada peta default (/api/media/java-map.svg, viewBox
// 680×286). Hanya dipakai bila peta itu yang terpasang; peta lain tampil
// tanpa titik yang bisa diklik.
const JAVA_MAP_MARKERS: { region: string; x: number; y: number }[] = [
  { region: "Brebes", x: 284.4, y: 123.0 },
  { region: "Semarang", x: 372.0, y: 130.8 },
  { region: "Gresik", x: 515.3, y: 142.5 },
]
const JAVA_MAP_SIZE = { w: 680, h: 286 }

type NewsletterState = "idle" | "sending" | "done" | "error"

function ResourceCover({ item }: { item: Resource }) {
  const { t } = useI18n()
  const year = item.published_date ? new Date(item.published_date).getFullYear() : null
  const tone =
    item.resource_type === "insights"
      ? "bg-cki-gold text-cki-black"
      : item.resource_type === "research"
        ? "bg-cki-green text-white"
        : "bg-cki-panel text-white"
  return (
    <div className={cn("relative flex aspect-[16/10] flex-col justify-between overflow-hidden p-4", tone)} aria-hidden="true">
      <span className="font-archivo-cond text-xs font-bold tracking-[0.12em] uppercase">{t(resourceLabel(item))}</span>
      <span className="line-clamp-2 font-caslon text-lg leading-tight italic opacity-90">{item.topic?.name}</span>
      {year ? (
        <span className="absolute right-3 bottom-1 font-archivo text-5xl font-bold opacity-25">{year}</span>
      ) : null}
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

  // Record an anonymous page view (no PII) once per mount.
  useEffect(() => {
    void visitApi.record()
  }, [])
  const [error, setError] = useState<string | null>(null)
  const [newsletter, setNewsletter] = useState<NewsletterState>("idle")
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
  // Satu daftar menu dengan satu gaya (Research … Contact).
  const navItems = [...(settings["nav.primary"] ?? []), ...(settings["nav.secondary"] ?? [])]
  // Tombol tanpa link disembunyikan (kosongkan link di Admin → Settings).
  const donate = settings["nav.donate"]?.href ? settings["nav.donate"] : null
  const filterTopics = settings["nav.filter_topics"] ?? []
  const whatWeDo = settings["home.what_we_do"]
  const projectsIntro = settings["home.projects_intro"]
  const globalReach = settings["home.global_reach"]
  const howYouCanHelp = settings["home.how_you_can_help"]
  const stayInformed = settings["home.stay_informed"]
  const footer = settings.footer
  const contact = footer.contact ?? {}
  const social = (footer.social ?? []).filter((s) => s.href)
  const partners = (footer.partners ?? []).filter((p) => p.label)
  const topics = bundle.topics ?? []
  const tileTopics = topics.filter((t) => t.display === "tile")
  const linkTopics = topics.filter((t) => t.display === "link")
  const initiatives = bundle.initiatives ?? []
  const resources = bundle.resources ?? []
  // Resources di beranda: artikel unggulan dulu; tanpa unggulan, yang terbaru.
  const featured = resources.filter((r) => r.featured)
  const homeResources = (featured.length > 0 ? featured : resources).slice(0, 3)

  // Intro miring di atas judul hanya tampil bila tidak mengulang judul.
  const heroTitle = `${site.heroTitleStart}${site.heroTitleLink}${site.heroTitleEnd}`.toLowerCase()
  const heroIntro = site.heroIntro?.trim()
  const showHeroIntro = !!heroIntro && !heroTitle.includes(heroIntro.toLowerCase())

  // Wilayah → program yang berlokasi di sana (dari metadata tagline).
  const programsIn = (region: string) =>
    initiatives.filter((p) =>
      taglineLocations(p.tagline).some((loc) => loc.toLowerCase().includes(region.toLowerCase())),
    )
  const isJavaMap = /java-map\.svg$/.test(globalReach.mapImage ?? "")

  // Tombol dukungan selalu tampil: link donasi bila diisi, lalu email
  // kontak, terakhir blok Kontak di footer.
  const supportHref =
    howYouCanHelp.ctaHref || (contact.email ? `mailto:${contact.email}` : "#contact")

  const ourWorkGroups: [string, NavLinkItem[]][] = [
    [t("Regions"), footer.regions ?? []],
    [t("Topics"), footer.topics ?? []],
    [t("Centers"), footer.centers ?? []],
  ]
  // Link akun (Sign In / Dashboard) tampil di menu hamburger.
  const authLinks: NavLinkItem[] = isAuthenticated
    ? [{ label: t("Dashboard"), href: "/admin" }]
    : [
        { label: t("Sign In"), href: "/login" },
        { label: t("Get Started"), href: "/register" },
      ]
  const closeMenu = () => setMobileOpen(false)

  const subscribe = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim()
    if (!email || newsletter === "sending") return
    setNewsletter("sending")
    siteApi
      .subscribe(email, lang)
      .then(() => setNewsletter("done"))
      .catch(() => setNewsletter("error"))
  }

  return (
    <div className="min-h-svh bg-background font-archivo text-cki-ink antialiased">
      {/* ── Header ─────────────────────────────────────────────── */}
      <header
        className={cn(
          "sticky top-0 z-40 bg-background transition-[height,box-shadow]",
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
          <nav aria-label={t("Main navigation")} className="ml-auto hidden xl:block">
            <ul className="flex items-center gap-6">
              {navItems.map((item) => (
                <li key={item.label}>
                  <SiteLink href={item.href} className={NAV_LINK}>
                    {item.label}
                  </SiteLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex shrink-0 items-center md:gap-2 xl:ml-4">
            {donate ? (
              <SiteLink
                href={donate.href}
                className="mr-2 hidden bg-cki-gold px-4 py-2 font-archivo-cond text-sm font-bold text-cki-black uppercase hover:bg-cki-gold-light md:inline-block"
              >
                {donate.label}
              </SiteLink>
            ) : null}

            <ThemeToggle variant="landing" />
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

            {/* Desktop lebar: semua menu sudah tampil, hamburger disembunyikan. */}
            <IconButton
              label={t("Open menu")}
              title={t("Menu")}
              onClick={() => setMobileOpen(true)}
              className="xl:hidden"
            >
              <Menu className="size-7" strokeWidth={2} />
            </IconButton>
          </div>
        </div>

        {/* ── Search / filter tray ────────────────────────────── */}
        {searchOpen || filterOpen ? (
          <div className="relative bg-cki-panel text-white">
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
        <div className="fixed inset-0 z-50 overflow-y-auto bg-cki-panel text-white" role="dialog" aria-modal="true">
          <div className={cn(CONTAINER, "flex h-[72px] items-center gap-4 md:h-24")}>
            <Logo siteName={site.name} inverted />
            {donate ? (
              <SiteLink
                href={donate.href}
                className="ml-auto bg-cki-gold px-4 py-2 font-archivo-cond text-sm font-bold text-cki-black uppercase"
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
            <nav aria-label={t("Main navigation")}>
              <ul className="space-y-3">
                {navItems.map((item) => (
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
                      <p className={FOOTER_LABEL}>{group}</p>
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

            <nav aria-label={t("Quick Links")}>
              <p className={FOOTER_LABEL}>{t("Quick Links")}</p>
              <ul className="space-y-3">
                {[...authLinks, ...(settings["nav.quick"] ?? [])].map((item) => (
                  <li key={item.label}>
                    <SiteLink
                      href={item.href}
                      onClick={closeMenu}
                      className={
                        item.button
                          ? "inline-block border-2 border-cki-gold px-4 py-2 font-archivo-cond text-sm font-bold hover:bg-cki-gold hover:text-cki-black"
                          : "text-lg hover:text-cki-gold"
                      }
                    >
                      {item.label}
                    </SiteLink>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      ) : null}

      <main id="main-content">
        {/* ── Hero ────────────────────────────────────────────── */}
        <section className={cn(CONTAINER, "grid items-center gap-10 pt-10 pb-16 md:pt-20 md:pb-24", site.heroImage && "lg:grid-cols-[1.1fr_1fr] lg:gap-16")}>
          <div>
            {showHeroIntro ? <p className="mb-4 font-caslon text-xl italic md:text-2xl">{heroIntro}</p> : null}
            <h1 className="max-w-[44rem] font-archivo text-[2rem] leading-[1.1] font-bold tracking-[-0.01em] sm:text-[2.375rem] md:text-[2.75rem]">
              {site.heroTitleStart}
              <Link to="/research" className="text-cki-green hover:underline">
                {site.heroTitleLink}
              </Link>
              {site.heroTitleEnd}
            </h1>
            <div className="mt-8 flex flex-wrap gap-3 md:mt-10">
              <a href="#initiatives" className={cn(BUTTON, "bg-cki-gold text-cki-black hover:bg-cki-gold-light")}>
                {t("See Our Programs")}
                <ArrowRight className="size-4" strokeWidth={2.5} />
              </a>
              <Link to="/research" className={BUTTON}>
                {t("Read Our Research")}
              </Link>
            </div>
          </div>

          {site.heroImage ? (
            <figure className="relative">
              <img
                src={site.heroImage}
                alt={site.heroImageAlt}
                className="aspect-[4/3] w-full object-contain"
                fetchPriority="high"
              />
              {site.heroImageAlt ? (
                <figcaption className="mt-2 font-caslon text-sm text-cki-gray italic">{site.heroImageAlt}</figcaption>
              ) : null}
            </figure>
          ) : null}
        </section>

        {/* ── What We Do + Topics ─────────────────────────────── */}
        <section id="about" className={cn(CONTAINER, "grid scroll-mt-24 gap-8 pb-20 md:grid-cols-[1fr_3fr] md:gap-12")}>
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
                  <span className="absolute top-0 left-0 flex max-w-[calc(100%-12px)] items-center gap-2 bg-background py-2 pr-3 pl-1.5 text-[15px] leading-tight font-bold sm:text-[1.0625rem] md:text-lg">
                    {topic.name}
                    <ArrowRight className="size-4 shrink-0 text-cki-gold transition-transform group-hover:translate-x-0.5" strokeWidth={2.5} />
                  </span>
                </Link>
              ))}
              {linkTopics.length > 0 ? (
                <div className="flex flex-col bg-cki-gold lg:aspect-[240/220]">
                  <h3 className="flex items-center gap-2 self-start bg-background py-2 pr-3 pl-1.5 text-[1.0625rem] leading-tight font-bold md:text-lg">
                    {t("Other Topics")}
                    <ArrowRight className="size-4 text-cki-gold" strokeWidth={2.5} />
                  </h3>
                  <ul className="mt-auto space-y-1.5 p-4 pt-5">
                    {linkTopics.map((topic) => (
                      <li key={topic.id}>
                        <Link to="/research" className="font-archivo-cond text-[13px] font-bold text-cki-black uppercase hover:underline">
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
        <section id="initiatives" className={cn(CONTAINER, "scroll-mt-24 pb-20")}>
          <p className={cn(INTRO, "border-t-[5px] border-cki-ink pt-6")}>{projectsIntro}</p>
          <ul className="mt-8 grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {initiatives.map((p) => {
              const { body, meta } = splitTagline(p.tagline)
              return (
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
                  <p className="mt-3 text-sm leading-relaxed text-cki-ink/85">{body}</p>
                  <InitiativeMeta meta={meta} className="mt-4 text-cki-ink/75" />
                  {/* Tombol selalu rata di dasar kartu. Launch Platform hanya
                      untuk URL luar (Admin → Content → Initiatives). */}
                  <div className="mt-auto flex flex-wrap gap-2 pt-6">
                    <Link to={`/initiatives/${p.slug}`} className={BUTTON}>
                      {t("Visit Project")}
                      <ArrowRight className="size-4" strokeWidth={2.5} />
                    </Link>
                    {isExternal(p.url) ? (
                      <SiteLink href={p.url} className={cn(BUTTON, "bg-cki-gold text-cki-black hover:bg-cki-gold-light")}>
                        {t("Launch Platform")}
                      </SiteLink>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        {/* ── Partners strip ──────────────────────────────────── */}
        {partners.length > 0 ? (
          <section aria-labelledby="partners-title" className={cn(CONTAINER, "pb-20")}>
            <div className="flex flex-col gap-6 border-y border-cki-line py-8 md:flex-row md:items-center md:gap-12">
              <h2 id="partners-title" className="shrink-0 font-archivo-cond text-sm font-bold tracking-[0.1em] text-cki-gray uppercase">
                {t("Partners & Supporters")}
              </h2>
              <ul className="flex flex-wrap items-center gap-x-10 gap-y-5">
                {partners.map((partner) => {
                  const mark = partner.logo ? (
                    <img src={partner.logo} alt={partner.label} className="h-10 w-auto max-w-40 object-contain grayscale transition hover:grayscale-0 dark:invert" />
                  ) : (
                    <span className="font-archivo text-lg font-bold text-cki-ink/70 transition-colors hover:text-cki-ink">
                      {partner.label}
                    </span>
                  )
                  return (
                    <li key={partner.label}>
                      {partner.href ? (
                        <SiteLink href={partner.href} className="block">
                          {mark}
                        </SiteLink>
                      ) : (
                        mark
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          </section>
        ) : null}

        {/* ── Area of Operation ───────────────────────────────── */}
        <section id="regions" className={cn(CONTAINER, "grid scroll-mt-24 items-center gap-8 pb-16 md:grid-cols-[1fr_1.6fr] md:gap-12")}>
          <div>
            <h2 className={SECTION_TITLE}>{globalReach.title}</h2>
            <div className="mt-5 space-y-4 text-lg leading-relaxed font-light">
              {(globalReach.intro ?? "")
                .split(/\n\s*\n/)
                .filter(Boolean)
                .map((para) => (
                  <p key={para}>{para}</p>
                ))}
            </div>
          </div>
          {globalReach.mapImage ? (
            <div className="relative">
              <img src={globalReach.mapImage} alt={globalReach.mapAlt} className="w-full" />
              {isJavaMap
                ? JAVA_MAP_MARKERS.map((m) => {
                    const programs = programsIn(m.region)
                    const href = programs[0] ? `/initiatives/${programs[0].slug}` : "#initiatives"
                    const label = programs.length
                      ? `${m.region}: ${programs.map((p) => p.title).join(", ")}`
                      : m.region
                    return (
                      <SiteLink
                        key={m.region}
                        href={href}
                        className="group absolute size-9 -translate-x-1/2 -translate-y-1/2 rounded-full outline-offset-2 focus-visible:outline-2 focus-visible:outline-cki-green"
                        style={{ left: `${(m.x / JAVA_MAP_SIZE.w) * 100}%`, top: `${(m.y / JAVA_MAP_SIZE.h) * 100}%` }}
                        aria-label={label}
                      >
                        <span className="absolute inset-1.5 rounded-full ring-2 ring-cki-gold/0 transition group-hover:ring-cki-gold group-hover:ring-offset-2" />
                        <span className="pointer-events-none absolute bottom-full left-1/2 mb-1 hidden -translate-x-1/2 bg-cki-panel px-2 py-1 text-xs font-bold whitespace-nowrap text-white group-hover:block group-focus-visible:block">
                          {label}
                        </span>
                      </SiteLink>
                    )
                  })
                : null}
            </div>
          ) : null}
        </section>

        {/* ── Resources ───────────────────────────────────────── */}
        <section id="insights" className={cn(CONTAINER, "grid scroll-mt-24 gap-8 pb-20 md:grid-cols-[1fr_3fr] md:gap-12")}>
          <div className="self-start">
            <h2 className={SECTION_TITLE}>{t("Resources")}</h2>
            <Link to="/research" className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-cki-green hover:underline">
              {t("See all publications")}
              <ArrowRight className="size-4" strokeWidth={2.5} />
            </Link>
          </div>
          <ul className="grid gap-8 sm:grid-cols-3">
            {homeResources.map((item) => (
              <li key={item.id}>
                <SiteLink href={resourceHref(item)} className="group block">
                  <ResourceCover item={item} />
                  <p className="mt-4 min-h-4 font-archivo-cond text-xs font-bold tracking-[0.08em] text-cki-green uppercase">
                    {item.topic?.name}
                  </p>
                  <h3 className="mt-1.5 text-lg leading-snug group-hover:text-cki-green">{item.title}</h3>
                </SiteLink>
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
      <footer className="bg-cki-panel text-white">
        <div className={cn(CONTAINER, "grid gap-12 py-14 md:grid-cols-2")}>
          <div>
            <h2 className="text-xl font-bold">{howYouCanHelp.title || t(HOW_YOU_CAN_HELP_FALLBACK.title)}</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/85">
              {howYouCanHelp.description || t(HOW_YOU_CAN_HELP_FALLBACK.description)}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <SiteLink href={supportHref} className={cn(BUTTON, "border-cki-gold bg-cki-gold text-cki-black hover:bg-cki-gold-light")}>
                {howYouCanHelp.cta || t("Support Us")}
              </SiteLink>
              {howYouCanHelp.secondary && howYouCanHelp.secondaryHref ? (
                <SiteLink href={howYouCanHelp.secondaryHref} className={cn(BUTTON, "text-white hover:text-cki-black")}>
                  {howYouCanHelp.secondary}
                </SiteLink>
              ) : null}
            </div>
          </div>
          <div>
            <h2 className="text-xl font-bold">{stayInformed.title}</h2>
            {stayInformed.description ? (
              <p className="mt-3 text-sm leading-relaxed text-white/85">{stayInformed.description}</p>
            ) : null}
            {newsletter === "done" ? (
              <p role="status" className="mt-4 flex items-start gap-2 border-l-4 border-cki-gold bg-white/5 px-4 py-3 text-sm">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-cki-gold" aria-hidden="true" />
                {t("Thank you! You're subscribed. Look out for our next update.")}
              </p>
            ) : (
              <form className="mt-4" onSubmit={subscribe}>
                <label htmlFor="landing-email" className="sr-only">
                  {t("Email")}
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    type="email"
                    id="landing-email"
                    name="email"
                    maxLength={254}
                    required
                    placeholder={`${t("Email")} *`}
                    className="min-w-0 flex-1 border border-white/70 bg-white px-3 py-2.5 text-[#1a1919] outline-none focus:border-cki-gold"
                  />
                  <button
                    type="submit"
                    disabled={newsletter === "sending"}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 bg-cki-gold px-5 py-2.5 font-archivo-cond text-sm font-bold text-cki-black hover:bg-cki-gold-light disabled:opacity-70"
                  >
                    {newsletter === "sending" ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                    {stayInformed.submit}
                  </button>
                </div>
                {newsletter === "error" ? (
                  <p role="alert" className="mt-2 text-sm text-cki-gold-light">
                    {t("Could not subscribe. Please try again.")}
                  </p>
                ) : null}
              </form>
            )}
          </div>
        </div>

        <div id="contact" className="scroll-mt-24 border-t border-white/10">
          <div className={cn(CONTAINER, "grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]")}>
            <div>
              <Logo siteName={site.name} inverted />
              {contact.address || contact.email || contact.phone ? (
                <address className="mt-5 space-y-2 text-sm text-white/85 not-italic">
                  {contact.address ? (
                    <p className="flex items-start gap-2 whitespace-pre-line">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-cki-gold" aria-hidden="true" />
                      {contact.address}
                    </p>
                  ) : null}
                  {contact.email ? (
                    <p className="flex items-center gap-2">
                      <Mail className="size-4 shrink-0 text-cki-gold" aria-hidden="true" />
                      <a href={`mailto:${contact.email}`} className="hover:text-cki-gold">
                        {contact.email}
                      </a>
                    </p>
                  ) : null}
                  {contact.phone ? (
                    <p className="flex items-center gap-2">
                      <Phone className="size-4 shrink-0 text-cki-gold" aria-hidden="true" />
                      <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} className="hover:text-cki-gold">
                        {contact.phone}
                      </a>
                    </p>
                  ) : null}
                </address>
              ) : null}
              {social.length > 0 ? (
                <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm font-bold">
                  {social.map((s) => (
                    <li key={s.label}>
                      <SiteLink href={s.href} className="hover:text-cki-gold">
                        {s.label}
                      </SiteLink>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <nav aria-label={t("Footer menu")}>
              <p className={FOOTER_LABEL}>{t("Explore")}</p>
              <ul className="space-y-2">
                {(footer.main ?? []).map((item) => (
                  <li key={item.label}>
                    <SiteLink href={item.href} className="text-sm hover:text-cki-gold">
                      {item.label}
                    </SiteLink>
                  </li>
                ))}
                {footer.ourWork ? (
                  <li>
                    <SiteLink href={footer.ourWork.href} className="text-sm hover:text-cki-gold">
                      {footer.ourWork.label}
                    </SiteLink>
                  </li>
                ) : null}
              </ul>
            </nav>

            {ourWorkGroups
              .filter(([, items]) => items.length > 0)
              .map(([group, items]) => (
                <nav key={group} aria-label={group}>
                  <p className={FOOTER_LABEL}>{group}</p>
                  <ul className="space-y-2">
                    {items.map((item) => (
                      <li key={item.label}>
                        <SiteLink href={item.href} className="text-sm hover:text-cki-gold">
                          {item.label}
                        </SiteLink>
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
          </div>
        </div>

        <div className="border-t border-white/10">
          <p className={cn(CONTAINER, "py-6 text-xs text-white/60")}>
            &copy; {new Date().getFullYear()} {site.copyright}
          </p>
        </div>
      </footer>
    </div>
  )
}
