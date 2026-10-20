import { useCallback, useEffect, useRef, useState } from "react"
import { Link, useNavigate } from "react-router"
import { Loader2 } from "lucide-react"
import logocki from "@/assets/logocki.jpeg"
import { useAuth } from "@/context/auth-context"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import { useI18n } from "@/i18n/i18n-context"
import { ApiError, siteApi } from "@/lib/api"
import type { NavLinkItem, Resource, ResourceType, SiteBundle } from "@/lib/types"
import { GEAR_PATH } from "./landingIcons"
import "./landing.css"

// Landing page konten sepenuhnya datang dari database via GET /api/site
// (site_settings copy + content catalog topics/initiatives/resources/regions).
// Tampilan mengikuti desain "ckigroup new" (markup + stylesheet tema
// di public/assets/css). Stylesheet itu global dan berat, jadi hanya dipasang
// selama halaman ini ter-mount supaya tidak bentrok dengan Tailwind di
// halaman admin/login.

const LANDING_STYLESHEETS = [
  "/assets/css/site-1.css",
  "/assets/css/site-2.css",
  "/assets/css/site-3.css",
  "/assets/css/site-4.css",
  // ?v= dinaikkan setiap isi file berubah: nama file tetap, jadi tanpa ini
  // browser/Cloudflare memakai salinan lama dari cache.
  "/assets/css/fonts.css?v=2",
]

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

const CLOSE_ICON_PATH =
  "M23 20.168l-8.185-8.187 8.185-8.174-2.832-2.807-8.182 8.179-8.176-8.179-2.81 2.81 8.186 8.196-8.186 8.184 2.81 2.81 8.203-8.192 8.18 8.192z"

// Dipasang hanya setelah data landing ada: skeleton & halaman error memakai
// Tailwind dan akan berantakan bila tertimpa stylesheet tema.
function useLandingStylesheets(enabled: boolean): boolean {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!enabled) return
    let pending = LANDING_STYLESHEETS.length
    const done = () => {
      pending -= 1
      if (pending === 0) setReady(true)
    }
    // Disisipkan di awal <head> (bukan di akhir) supaya landing.css tetap
    // menang saat spesifisitasnya sama, sama seperti urutan di desain aslinya.
    const anchor = document.head.firstChild
    const links = LANDING_STYLESHEETS.map((href) => {
      const link = document.createElement("link")
      link.rel = "stylesheet"
      link.href = href
      link.onload = done
      link.onerror = done
      document.head.insertBefore(link, anchor)
      return link
    })
    return () => {
      links.forEach((link) => link.remove())
      setReady(false)
    }
  }, [enabled])
  return ready
}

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

function Logo({ siteName, subClass = "site-logo-cki-sub" }: { siteName: string; subClass?: string }) {
  return (
    <Link to="/" rel="home" className="site-logo site-logo-cki">
      <img className="logo-cki-mark" src={logocki} alt={siteName} />
      <span className="site-logo-cki-text">
        <span className="site-logo-cki-title">Center for Knowledge</span>
        <span className={subClass}>Indonesia</span>
      </span>
    </Link>
  )
}

function CloseIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="#ffffff">
      <path d={CLOSE_ICON_PATH} />
    </svg>
  )
}

function LinkList({ items }: { items: NavLinkItem[] }) {
  return (
    <ul className="menu">
      {items.map((item) => (
        <li key={item.label} className="menu-item">
          <span className="menu-item-title">
            <SiteLink href={item.href}>{item.label}</SiteLink>
          </span>
        </li>
      ))}
    </ul>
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
  const stylesReady = useLandingStylesheets(bundle !== null && error === null)
  // Header menempel di atas saat halaman di-scroll: CSS tema menyediakan
  // varian ringkas header.sticky (fixed, 60px) yang dulu dipasang JS tema.
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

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
  if (!bundle || !stylesReady) {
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
  // Nav sekunder di header desain ini hanya muat dua item, jadi link akun
  // (Sign In / Dashboard) tampil di menu hamburger.
  const authLinks: NavLinkItem[] = isAuthenticated
    ? [{ label: t("Dashboard"), href: "/admin" }]
    : [
        { label: t("Sign In"), href: "/login" },
        { label: t("Get Started"), href: "/register" },
      ]

  return (
    <main className="dialog-off-canvas-main-canvas landing-root">
      {/* ── Header ─────────────────────────────────────────────── */}
      {/* Class show-tray / show dulu dipasang oleh JS tema asli; tanpa itu tray
          search & filter tetap tersembunyi di luar layar. */}
      <div id="tray-nav-wrapper" className={searchOpen || filterOpen ? "show-tray" : undefined}>
        <div id="tray-nav-canvas">
          <header className={scrolled ? "sticky" : undefined}>
            <div className="container header-wrapper">
              <div className="region region-primary-nav">
                <div className="block block-system block-system-branding-block">
                  <Logo siteName={site.name} subClass="site-logo-cki-title" />
                </div>
                <nav role="navigation" aria-label={t("Main navigation")} className="block block-menu navigation menu--main">
                  <div className="menu-wrapper">
                    <ul className="menu">
                      {navPrimary.map((item) => (
                        <li key={item.label} className="menu-item menu-item--collapsed">
                          <SiteLink href={item.href}>{item.label}</SiteLink>
                        </li>
                      ))}
                    </ul>
                  </div>
                </nav>
              </div>

              <div className="header-right">
                <div className="region region-secondary-nav">
                  <nav role="navigation" aria-label={t("Secondary navigation")} className="block block-menu navigation menu--secondary">
                    <ul className="menu">
                      {navSecondary.map((item) => (
                        <li key={item.label} className="menu-item">
                          <SiteLink href={item.href}>{item.label}</SiteLink>
                        </li>
                      ))}
                    </ul>
                  </nav>
                  {donate ? (
                    <nav role="navigation" aria-label={t("Donate")} className="block block-menu navigation menu--donate">
                      <ul className="menu">
                        <li className="menu-item">
                          <SiteLink href={donate.href}>{donate.label}</SiteLink>
                        </li>
                      </ul>
                    </nav>
                  ) : null}
                </div>

                <LanguageSwitcher variant="landing" />

                <button
                  type="button"
                  className="tray-toggle search-toggle"
                  aria-label={t("Toggle search menu")}
                  title={t("Search")}
                  onClick={() => {
                    setSearchOpen(!searchOpen)
                    setFilterOpen(false)
                  }}
                >
                  <svg viewBox="0 0 18 19" version="1.1" xmlns="http://www.w3.org/2000/svg">
                    <g transform="translate(1 1)" strokeWidth="2" fill="none" fillRule="evenodd">
                      <circle cx="7.69047619" cy="7.69047619" r="7.69047619" shapeRendering="geometricPrecision" />
                      <path strokeLinecap="square" d="M13 14l2.3998058 2.3998058" shapeRendering="geometricPrecision" />
                    </g>
                  </svg>
                </button>

                {filterTopics.length > 0 ? (
                  <button
                    type="button"
                    className="tray-toggle filter-toggle"
                    aria-label={t("Toggle filter menu")}
                    title={t("Filter by topic")}
                    onClick={() => {
                      setFilterOpen(!filterOpen)
                      setSearchOpen(false)
                    }}
                  >
                    <span className="filter-icon">
                      <svg width="22px" height="24px" viewBox="0 0 22 24" version="1.1" xmlns="http://www.w3.org/2000/svg">
                        <g stroke="none" strokeWidth="1" fill="none" fillRule="evenodd">
                          <g transform="translate(-194.000000, -186.000000)" strokeWidth="2">
                            <g transform="translate(195.018833, 187.000000)">
                              <path d={GEAR_PATH} />
                            </g>
                          </g>
                        </g>
                      </svg>
                    </span>
                  </button>
                ) : null}

                <button
                  type="button"
                  className="menu-toggle"
                  aria-label={t("Open menu")}
                  title={t("Menu")}
                  onClick={() => setMobileOpen(!mobileOpen)}
                >
                  <div className="ts-menu-toggle-wrapper">
                    <span></span>
                  </div>
                </button>
              </div>
            </div>
          </header>

          {/* ── Mobile / hamburger menu ─────────────────────────── */}
          {/* CSS tema menyembunyikan menu (visibility: hidden) kecuali ada class
              "expanded" — dulu dipasang oleh JS tema asli. */}
          <div
            className={mobileOpen ? "mobile-menu-target expanded" : "mobile-menu-target"}
            style={{ display: mobileOpen ? "block" : "none" }}
          >
            <div className="ts-mobile-menu__wrapper">
              <div className="region region-hamburger-nav container">
                <div className="hamburger-header">
                  <Logo siteName={site.name} />
                  {donate ? (
                    <div className="donate-menu">
                      <ul className="menu">
                        <li className="menu-item">
                          <SiteLink href={donate.href}>{donate.label}</SiteLink>
                        </li>
                      </ul>
                    </div>
                  ) : null}
                  <button
                    type="button"
                    className="mega_menu_close"
                    aria-label={t("Close menu")}
                    onClick={() => setMobileOpen(false)}
                  >
                    <CloseIcon />
                  </button>
                </div>
                <div className="hamburger-content">
                  <nav role="navigation" aria-label={t("Quick Links")} className="block block-menu navigation menu--quick-links margin-bottom-md">
                    <div className="menu-wrapper">
                      <ul className="menu">
                        <li className="menu-item">
                          <span>{t("Quick Links")}</span>
                        </li>
                        {[...authLinks, ...(settings["nav.quick"] ?? [])].map((item) => (
                          <li key={item.label} className="menu-item">
                            <SiteLink
                              href={item.href}
                              className={item.button ? "button small" : ""}
                              onClick={() => setMobileOpen(false)}
                            >
                              {item.label}
                            </SiteLink>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </nav>

                  <nav role="navigation" aria-label={t("Main navigation")} className="block block-menu navigation menu--main">
                    <ul className="menu">
                      {[...navPrimary, ...navSecondary].map((item) => (
                        <li key={item.label} className="menu-item menu-item--collapsed">
                          <SiteLink href={item.href} onClick={() => setMobileOpen(false)}>
                            {item.label}
                          </SiteLink>
                        </li>
                      ))}
                    </ul>
                  </nav>

                  {footer.ourWork ? (
                    <nav role="navigation" aria-label={t("Our Work")} className="block block-menu navigation menu--footer-secondary">
                      <ul className="menu">
                        <li className="menu-item menu-item--expanded">
                          <span className="menu-item-title">
                            <SiteLink href={footer.ourWork.href} className="flexible-row-submenu">
                              {footer.ourWork.label}
                            </SiteLink>
                          </span>
                          <ul className="menu">
                            {ourWorkGroups
                              .filter(([, items]) => items.length > 0)
                              .map(([group, items]) => (
                                <li key={group} className="menu-item menu-item--expanded">
                                  <span className="menu-item-title">
                                    <span>{group}</span>
                                  </span>
                                  <LinkList items={items} />
                                </li>
                              ))}
                          </ul>
                        </li>
                      </ul>
                    </nav>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {/* ── Search / filter tray ────────────────────────────── */}
          <div id="tray-nav">
            <div
              className="region region-CKIn-custom"
              style={{ display: searchOpen || filterOpen ? "block" : "none" }}
            >
              {filterOpen && (
                <div className="block block-CKI-filter">
                  <div className="filter-tray tray-contents content-side-padding show">
                    <div className="header">
                      <h2 className="h2 white">{t("Filter Your Site Experience by Topic")}</h2>
                      <p className="white">
                        {t("Applying the filters below will filter all articles, data, insights and projects by the topic area you select.")}
                      </p>
                    </div>
                    <ul>
                      {filterTopics.map((f) => (
                        <li key={f.label}>
                          <SiteLink href={f.href} className="sitewide-content-filter white h4">
                            {f.label}{" "}
                            <span className="filter-description italic-tiny black">
                              {t("filter site by {topic}", { topic: f.label })}
                            </span>
                          </SiteLink>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className="tray-nav__close"
                      aria-label={t("Close filter menu")}
                      onClick={() => setFilterOpen(false)}
                    >
                      <CloseIcon />
                    </button>
                  </div>
                </div>
              )}
              {searchOpen && (
                <div className="block block-CKI-search">
                  <div className="search-tray tray-contents show">
                    <h2 className="h2 white">{t("Search {site}", { site: site.name })}</h2>
                    <p className="tray-nav-description">
                      {t("Not sure where to find something? Search all of the site's content.")}
                    </p>
                    <form
                      className="single-border"
                      onSubmit={(e) => {
                        e.preventDefault()
                        // Pencarian diteruskan ke halaman Research (?q= mengisi kotak cari di sana).
                        const q = String(new FormData(e.currentTarget).get("keys") ?? "").trim()
                        navigate(q ? `/research?q=${encodeURIComponent(q)}` : "/research")
                      }}
                    >
                      <div className="input-wrapper">
                        {/* <label htmlFor="landing-search"></label> */}
                        <input className="ghost" type="text" name="keys" id="landing-search" autoFocus />
                      </div>
                      <input className="button ghost form" type="submit" value={t("Search")} />
                    </form>
                    <button
                      type="button"
                      className="tray-nav__close"
                      aria-label={t("Close search menu")}
                      onClick={() => setSearchOpen(false)}
                    >
                      <CloseIcon />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div id="main-content" className="region region-content">
        <article className="node">
          <div className="layout layout--onecol">
            <div className="layout__region layout__region--content">
              {/* ── Hero ────────────────────────────────────────── */}
              <div className="block block-layout-builder">
                <div className="grid homepage-hero">
                  <div className="hero-text-area content-side-padding">
                    <div className="text-formatted field field--name-field-hero-intro">
                      <p>{site.heroIntro}</p>
                    </div>
                    <h1 className="homepage-hero-heading heading-1 hocus-primary mt-0 mb-xs">
                      {site.heroTitleStart}
                      <Link to="/research">{site.heroTitleLink}</Link>
                      {site.heroTitleEnd}
                    </h1>
                    <div className="field field--name-field-featured-items field__items">
                      {(heroFeatured.length > 0 ? heroFeatured : [null, null]).map((item, i) => (
                        <div key={item?.id ?? `empty-${i}`} className="field__item">
                          <div className="display-type-title node ds-1col clearfix">
                            <div className="field field-name-field-type">
                              {item ? t(resourceLabel(item)) : null}
                            </div>
                            <div className="field field-name-node-title">
                              <h3>
                                {item ? (
                                  <SiteLink href={resourceHref(item)}>{item.title}</SiteLink>
                                ) : null}
                              </h3>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* ── What We Do + Topics ─────────────────────────── */}
              <div id="topics" className="block-CKI-topics container grid unfriendly-block columns-25-75">
                <h2 className="h3 layout__region layout__region--header top-border-thick margin-bottom-md">
                  {t("What We Do")}
                </h2>
                <div className="layout__region layout__region--listing">
                  <div className="intro margin-bottom-md">{whatWeDo}</div>
                  <div className="program-center-wrapper">
                    {tileTopics.map((t) => (
                      <div key={t.id} className="views-row">
                        <Link to="/research">{t.name}</Link>{" "}
                        {t.image ? (
                          <img loading="lazy" src={t.image} width="240" height="220" alt={t.alt} />
                        ) : null}
                      </div>
                    ))}
                    <div className="views-row centers-block">
                      <h3 className="view-title">{t("Other Topics")}</h3>
                      {linkTopics.map((t) => (
                        <div key={t.id} className="views-row">
                          <Link to="/research">{t.name}</Link>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Projects ────────────────────────────────────── */}
              <div
                id="initiatives"
                className="block-content--type-narrative-taxonomy block--views-block--homepage-projects--cards block block-layout-builder"
              >
                <div className="unfriendly-block">
                  <div className="grid top-border-thick">
                    <div className="narrative-taxonomy">
                      <p>{projectsIntro}</p>
                    </div>
                  </div>
                  <div className="content grid">
                    <div className="layout__region--listing">
                      <div className="card-listing content-listing view view-homepage-projects">
                        <div className="view-content">
                          <div className="item-list">
                            <ul className="listing-items">
                              {(bundle.initiatives ?? []).map((p) => (
                                <li key={p.id}>
                                  <div className="project_detail">
                                    <div className="display-card ds-1col clearfix card">
                                      <div className="card-image">
                                        {p.image ? (
                                          <img loading="lazy" src={p.image} width="463" height="330" alt={p.alt} />
                                        ) : null}
                                      </div>
                                      <div className="card-text">
                                        <h3 className="teaser-title margin-top-xs">
                                          <Link to={`/initiatives/${p.slug}`}>{p.title}</Link>
                                        </h3>
                                        <div className="card-teaser-text">
                                          <div className="secondary">
                                            <p>{p.tagline}</p>
                                          </div>
                                          {/* Launch Platform hanya untuk URL luar (field URL di
                                              Admin → Content → Initiatives); Visit Project ke
                                              halaman detail program. */}
                                          {isExternal(p.url) ? (
                                            <SiteLink href={p.url} className="button small">
                                              {t("Launch Platform")}
                                            </SiteLink>
                                          ) : null}
                                          <Link to={`/initiatives/${p.slug}`} className="button small white">
                                            {t("Visit Project")}
                                          </Link>
                                        </div>
                                        <div className="subtext margin-top-xs top-border-tiny"></div>
                                      </div>
                                    </div>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Global Reach ────────────────────────────────── */}
              <div id="regions" className="has-white-background-color block block-cki-maps block-cki-region-map-block">
                <div className="global-reach-layout">
                  <div className="global-reach-text">
                    <h2 className="h3 top-border-thick">{globalReach.title}</h2>
                    <div className="intro">
                      <p>{globalReach.intro}</p>
                    </div>
                  </div>
                  {globalReach.mapImage ? (
                    <div className="cki-region-map has-white-background-color">
                      <img src={globalReach.mapImage} alt={globalReach.mapAlt} />
                    </div>
                  ) : null}
                </div>
              </div>

              {/* ── Resources ───────────────────────────────────── */}
              <div id="insights" className="block-content--type-listing-block block--views-block--content-listing--teasers block block-layout-builder">
                <div className="display-default teasers-content_listing content_listing grid margin-bottom-lg unfriendly-block">
                  <div className="layout__region layout__region--header top-border-thick margin-bottom-md">
                    <h2 className="h3 margin-zero">{t("Resources")}</h2>
                  </div>
                  <div className="layout__region layout__region--listing">
                    <div className="content-listing desktop-3 view view-content-listing">
                      <div className="view-content">
                        <div className="item-list">
                          <ul className="listing-items">
                            {resources.slice(0, 3).map((item) => (
                              <li key={item.id}>
                                <div className="display-teaser teaser-item">
                                  <div className="tags topic-tag margin-top-xs">
                                    {item.topic?.name ? <a>{item.topic.name}</a> : null}
                                  </div>
                                  <div className="teaser__inner-wrapper">
                                    <div className="left-section margin-bottom-xs">
                                      <h3 className="teaser-title margin-top-xs">
                                        <SiteLink href={resourceHref(item)}>{item.title}</SiteLink>
                                      </h3>
                                      <span className="content-type-region bundle">
                                        {t(resourceLabel(item))}
                                      </span>
                                      <span className="date-region date">
                                        {fmtDate(item.published_date, locale)}
                                      </span>
                                    </div>
                                    <div className="right-section margin-top-xs margin-bottom-xs"></div>
                                  </div>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer>
        <div className="region region-footer-top">
          <div className="container">
            <div className="footer-padding">
              <div className="block block-cki-block block-how-you-can-help">
                <h3 className="h4 white">{howYouCanHelp.title || t(HOW_YOU_CAN_HELP_FALLBACK.title)}</h3>
                <p>{howYouCanHelp.description || t(HOW_YOU_CAN_HELP_FALLBACK.description)}</p>
                <ul className="menu">
                  {howYouCanHelp.cta && howYouCanHelp.ctaHref ? (
                    <li className="menu-item">
                      <span className="menu-item-title">
                        <SiteLink href={howYouCanHelp.ctaHref} className="button small">
                          {howYouCanHelp.cta}
                        </SiteLink>
                      </span>
                    </li>
                  ) : null}
                  {howYouCanHelp.secondary && howYouCanHelp.secondaryHref ? (
                    <li className="menu-item">
                      <span className="menu-item-title">
                        <SiteLink href={howYouCanHelp.secondaryHref} className="button small">
                          {howYouCanHelp.secondary}
                        </SiteLink>
                      </span>
                    </li>
                  ) : null}
                </ul>
              </div>
              <div className="block block-webform block-webform-block grid">
                <div className="webform-outer">
                  <h2>{stayInformed.title}</h2>
                  <form
                    className="webform-submission-form all-inputs-inline cki-stay-informed-footer"
                    onSubmit={(e) => e.preventDefault()}
                  >
                    <div className="webform-flexbox form-wrapper">
                      <div className="webform-flex webform-flex--1">
                        <div className="webform-flex--container">
                          <div className="input-wrapper form-item form-type-email form-item-email">
                            <label htmlFor="landing-email" className="form-required">
                              {t("Email")}
                            </label>
                            <input
                              type="email"
                              id="landing-email"
                              name="email"
                              size={60}
                              maxLength={254}
                              className="form-email required"
                              required
                              aria-required="true"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="form-actions form-wrapper">
                      <input
                        className="webform-button--submit button button--primary form-submit"
                        type="submit"
                        value={stayInformed.submit}
                      />
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="region-footer">
          <div className="container">
            <div className="footer-padding">
              <div className="footer-logo margin-bottom-md">
                <Logo siteName={site.name} />
              </div>

              <div className="region region-footer-left">
                <nav role="navigation" aria-label={t("Footer menu")} className="block block-menu navigation menu--footer-main">
                  <LinkList items={footer.main ?? []} />
                </nav>
                {footer.ourWork ? (
                  <nav role="navigation" aria-label={t("Our Work")} className="block block-menu navigation menu--footer-secondary">
                    <ul className="menu">
                      <li className="menu-item menu-item--expanded">
                        <span className="menu-item-title">
                          <SiteLink href={footer.ourWork.href} className="flexible-row-submenu">
                            {footer.ourWork.label}
                          </SiteLink>
                        </span>
                        <ul className="menu">
                          <li className="menu-item menu-item--expanded">
                            <span className="menu-item-title">
                              <span>{t("Regions")}</span>
                            </span>
                            <LinkList items={footer.regions ?? []} />
                          </li>
                        </ul>
                      </li>
                    </ul>
                  </nav>
                ) : null}
              </div>

              <div className="region region-footer-right">
                <div className="block block-cki-block block-copyright-block">
                  <p>
                    &copy; {new Date().getFullYear()} {site.copyright}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </main>
  )
}
