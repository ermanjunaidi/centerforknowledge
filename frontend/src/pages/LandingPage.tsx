import { Link } from "react-router"
import { useAuth } from "@/context/AuthContext"
import { ArrowRight, Menu, Search, X } from "lucide-react"
import { useState } from "react"
import logocki from "@/assets/logocki.jpeg"
import {
  wriSite,
  wriNav,
  wriHeroInsights,
  wriTopics,
  wriOtherTopics,
  wriWhatWeDo,
  wriInitiatives,
  wriInitiativesIntro,
  wriGlobalReach,
  wriRegions,
  wriFeaturedLarge,
  wriFeaturedSide,
  wriRecentlyPublished,
  wriStayInformed,
  wriHowYouCanHelp,
  wriFooter,
} from "@/data/wriData"

// Palette extracted from the "halaman depan" design mockup.
// Colors used inline: olive dark #303e2c, gold #bdbd45, deep olive #7c6d2a,
// muted olive #8f8e6d, cream #f4f0e4, ink #1a1a1a, footer #303030.

function Logo({ white = false }: { white?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2">
      <img
        src={logocki}
        alt={wriSite.name}
        className={white ? "h-10 w-auto rounded-sm bg-white p-1" : "h-9 w-auto"}
      />
      <div className="flex flex-col items-start leading-tight text-left">
        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#7c6d2a]">
          Center of Knowledge
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8f8e6d]">
          Indonesia
        </span>
      </div>
    </Link>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 text-sm font-bold uppercase tracking-[0.18em] text-[#7c6d2a]">
      <span className="h-px w-8 bg-[#bdbd45]" />
      {children}
    </h2>
  )
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex min-h-svh flex-col bg-white font-sans text-[#1a1a1a] antialiased">
      {/* ── Top bar ─────────────────────────────────────────────── */}
      <div className="bg-[#303e2c] text-white">
        <div className="mx-auto flex h-9 max-w-[1390px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-wide">
            {wriSite.tagline}
          </p>
          <div className="flex items-center gap-4">
            <a href="#topics" className="text-xs font-semibold text-white/85 hover:text-white">
              Topics
            </a>
            <a href="#regions" className="hidden text-xs font-semibold text-white/85 hover:text-white sm:inline">
              Regions
            </a>
            {isAuthenticated ? (
              <Link to="/admin" className="text-xs font-bold text-[#bdbd45]">
                Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="rounded-sm bg-[#bdbd45] px-3 py-0.5 text-xs font-bold text-[#1a1a1a]"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* ── Header ──────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-[#e5e0d2] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[76px] max-w-[1390px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Logo />

          <nav className="hidden items-center gap-7 lg:flex">
            {wriNav.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="text-[15px] font-semibold text-[#4a4a4a] transition-colors hover:text-[#7c6d2a]"
              >
                {item.label}
              </a>
            ))}
            <span className="h-5 w-px bg-[#e5e0d2]" />
            <a
              href="#donate"
              className="rounded-sm bg-[#7c6d2a] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#5d5019]"
            >
              Donate
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="#"
              aria-label="Search"
              className="hidden h-10 w-10 items-center justify-center text-[#4a4a4a] hover:text-[#7c6d2a] lg:flex"
            >
              <Search className="h-5 w-5" />
            </a>
            <button
              className="lg:hidden"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#e5e0d2] bg-white px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-3">
              {wriNav.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-semibold text-[#4a4a4a]"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-2 flex flex-col gap-2 border-t pt-3">
                {isAuthenticated ? (
                  <Link to="/admin" onClick={() => setMobileOpen(false)}>
                    <span className="block rounded-sm bg-[#7c6d2a] px-4 py-2 text-center text-sm font-bold text-white">
                      Dashboard
                    </span>
                  </Link>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      <span className="block rounded-sm border border-[#7c6d2a] px-4 py-2 text-center text-sm font-bold text-[#7c6d2a]">
                        Sign In
                      </span>
                    </Link>
                    <Link to="/register" onClick={() => setMobileOpen(false)}>
                      <span className="block rounded-sm bg-[#7c6d2a] px-4 py-2 text-center text-sm font-bold text-white">
                        Get Started
                      </span>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ── Two-column body: main + sidebar ─────────────────────── */}
      <div className="mx-auto flex w-full max-w-[1390px] flex-1 flex-col-reverse lg:flex-row">
        {/* Main content */}
        <main className="min-w-0 flex-1 px-4 pb-4 sm:px-6 lg:px-8 lg:pr-12">
          {/* Hero */}
          <section className="relative overflow-hidden rounded-b-lg bg-[#303e2c]">
            <img
              src="/wri/hero-forest.jpg"
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-45"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1a1a1a]/80 via-[#303e2c]/40 to-transparent" />
            <div className="relative px-6 pb-14 pt-20 sm:px-10 sm:pt-24">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#bdbd45]">
                {wriSite.heroIntro}
              </p>
              <h1 className="mt-4 max-w-2xl font-serif text-3xl font-semibold leading-tight text-white sm:text-4xl lg:text-[2.75rem]">
                {wriSite.heroTitleStart}
                <a
                  href={wriSite.heroTitleLinkHref}
                  className="underline decoration-[#bdbd45] decoration-4 underline-offset-8 transition-colors hover:text-[#bdbd45]"
                >
                  {wriSite.heroTitleLink}
                </a>
                {wriSite.heroTitleEnd}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85">
                {wriSite.heroSubtitle}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#topics"
                  className="rounded-sm bg-[#bdbd45] px-6 py-3 text-sm font-bold text-[#1a1a1a] transition-colors hover:bg-[#d2d25e]"
                >
                  Explore Our Work
                </a>
                <a
                  href="#donate"
                  className="rounded-sm border border-white/50 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-white/10"
                >
                  Donate
                </a>
              </div>
            </div>
          </section>

          {/* Under-hero insights */}
          <section className="mt-6">
            <div className="grid gap-4 sm:grid-cols-2">
              {wriHeroInsights.map((item) => (
                <a
                  key={item.title}
                  href={item.href}
                  className="group flex items-center gap-4 rounded-lg border border-[#e5e0d2] bg-white p-5 transition-colors hover:border-[#bdbd45] hover:bg-[#faf8f0]"
                >
                  <div className="flex-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#7c6d2a]">
                      {item.type}
                    </p>
                    <h3 className="mt-2 text-base font-semibold leading-snug text-[#1a1a1a] group-hover:text-[#7c6d2a]">
                      {item.title}
                    </h3>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-[#bdbd45]" />
                </a>
              ))}
            </div>
          </section>

          {/* What We Do + Topics */}
          <section id="topics" className="mt-12">
            <SectionLabel>What We Do</SectionLabel>
            <p className="mt-4 text-[15px] leading-relaxed text-[#4a4a4a]">
              {wriWhatWeDo}
            </p>
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {wriTopics.map((topic) => (
                <a
                  key={topic.name}
                  href={topic.href}
                  className="group relative flex h-28 flex-col justify-end overflow-hidden rounded-md"
                >
                  <img
                    src={topic.image}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                  <span className="relative p-3 text-base font-bold text-white">
                    {topic.name}
                  </span>
                </a>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#e5e0d2] pt-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#8f8e6d]">
                Other Topics
              </span>
              {wriOtherTopics.map((topic) => (
                <a
                  key={topic.label}
                  href={topic.href}
                  className="text-sm font-semibold text-[#7c6d2a] hover:underline"
                >
                  {topic.label}
                </a>
              ))}
            </div>
          </section>

          {/* Initiatives */}
          <section id="initiatives" className="mt-14">
            <SectionLabel>Initiatives</SectionLabel>
            <p className="mt-4 max-w-2xl text-[15px] font-medium leading-relaxed text-[#4a4a4a]">
              {wriInitiativesIntro}
            </p>
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {wriInitiatives.map((item) => (
                <a
                  key={item.title}
                  href={item.href}
                  className="group flex flex-col overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-[#e5e0d2] transition-shadow hover:shadow-md"
                >
                  <div className="overflow-hidden">
                    <img
                      src={item.image}
                      alt=""
                      className="aspect-[16/9] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-bold leading-snug text-[#1a1a1a] group-hover:text-[#7c6d2a]">
                      {item.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4a4a4a]">
                      {item.tagline}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <a
                        href={item.platformUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-sm bg-[#7c6d2a] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#5d5019]"
                      >
                        Launch Platform
                      </a>
                      <a
                        href={item.href}
                        className="text-sm font-bold text-[#7c6d2a] hover:underline"
                      >
                        Visit Project
                      </a>
                      {item.partOf && (
                        <span className="ml-auto text-xs text-[#8f8e6d]">
                          Part of{" "}
                          <a
                            href={item.partOfHref}
                            className="font-semibold text-[#7c6d2a] hover:underline"
                          >
                            {item.partOf}
                          </a>
                        </span>
                      )}
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </section>

          {/* Global Reach */}
          <section id="regions" className="mt-14 rounded-lg bg-[#303e2c] p-8 sm:p-10">
            <SectionLabel>Our Global Reach</SectionLabel>
            <h3 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
              Working in more than 50 nations
            </h3>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80">
              {wriGlobalReach}
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              {wriRegions.map((region) => (
                <a
                  key={region.label}
                  href={region.href}
                  className="rounded-full border border-[#bdbd45]/60 px-4 py-1.5 text-sm font-semibold text-[#f4f0e4] transition-colors hover:bg-[#bdbd45] hover:text-[#1a1a1a]"
                >
                  {region.label}
                </a>
              ))}
            </div>
          </section>

          {/* Featured Resources */}
          <section id="insights" className="mt-14">
            <SectionLabel>Featured Resources</SectionLabel>
            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              <a
                href={wriFeaturedLarge.href}
                className="group flex flex-col overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-[#e5e0d2] transition-shadow hover:shadow-md"
              >
                <div className="overflow-hidden">
                  <img
                    src={wriFeaturedLarge.image}
                    alt=""
                    className="aspect-[16/10] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#7c6d2a]">
                    {wriFeaturedLarge.topic}
                  </p>
                  <h3 className="mt-2 text-xl font-bold leading-snug text-[#1a1a1a] group-hover:text-[#7c6d2a]">
                    {wriFeaturedLarge.title}
                  </h3>
                  <div className="mt-3 flex items-center gap-2 text-sm text-[#8f8e6d]">
                    <span className="font-semibold text-[#7c6d2a]">
                      {wriFeaturedLarge.type}
                    </span>
                    <span>·</span>
                    <span>{wriFeaturedLarge.date}</span>
                  </div>
                </div>
              </a>
              <div className="flex flex-col gap-4">
                {wriFeaturedSide.map((item) => (
                  <a
                    key={item.title}
                    href={item.href}
                    className="group flex gap-4 rounded-lg bg-white p-4 shadow-sm ring-1 ring-[#e5e0d2] transition-shadow hover:shadow-md"
                  >
                    {item.image && (
                      <div className="w-24 shrink-0 overflow-hidden rounded">
                        <img
                          src={item.image}
                          alt=""
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="flex flex-1 flex-col">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#7c6d2a]">
                        {item.topic}
                      </p>
                      <h4 className="mt-1 flex-1 text-[15px] font-bold leading-snug text-[#1a1a1a] group-hover:text-[#7c6d2a]">
                        {item.title}
                      </h4>
                      <div className="mt-2 flex items-center gap-2 text-xs text-[#8f8e6d]">
                        <span className="font-semibold text-[#7c6d2a]">
                          {item.type}
                        </span>
                        <span>·</span>
                        <span>{item.date}</span>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </section>

          {/* Recently Published */}
          <section id="research" className="mt-14">
            <SectionLabel>Recently Published</SectionLabel>
            <div className="mt-4 divide-y divide-[#e5e0d2] border-y border-[#e5e0d2]">
              {wriRecentlyPublished.map((item) => (
                <a
                  key={item.title}
                  href={item.href}
                  className="group grid gap-1 py-4 md:grid-cols-12 md:items-baseline"
                >
                  <span className="text-xs font-bold uppercase tracking-wider text-[#8f8e6d] md:col-span-2">
                    {item.topic}
                  </span>
                  <span className="font-semibold text-[#1a1a1a] group-hover:text-[#7c6d2a] md:col-span-6">
                    {item.title}
                  </span>
                  <span className="text-sm font-semibold text-[#7c6d2a] md:col-span-2">
                    {item.type}
                  </span>
                  <span className="text-sm text-[#8f8e6d] md:col-span-2 md:text-right">
                    {item.date ?? ""}
                  </span>
                </a>
              ))}
            </div>
          </section>
        </main>

        {/* Sidebar */}
        <aside className="w-full shrink-0 border-b border-[#e5e0d2] bg-[#f4f0e4] p-5 sm:p-6 lg:sticky lg:top-[76px] lg:block lg:h-[calc(100vh-76px)] lg:w-[300px] lg:border-b-0 lg:overflow-y-auto">
          <div className="hidden lg:block">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7c6d2a]">
              Quick Links
            </p>
            <ul className="mt-4 space-y-1">
              {[
                { label: "Research", href: "#research" },
                { label: "Data", href: "#data" },
                { label: "Initiatives", href: "#initiatives" },
                { label: "Insights", href: "#insights" },
                { label: "Our Approach", href: "#approach" },
                { label: "Our Work", href: "#work" },
              ].map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    className="block rounded px-3 py-2 text-sm font-semibold text-[#1a1a1a] transition-colors hover:bg-[#eae4d2] hover:text-[#7c6d2a]"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 rounded-lg bg-[#303e2c] p-5 text-white">
            <p className="text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
              Stay Informed
            </p>
            <p className="mt-2 text-sm text-white/80">{wriStayInformed.description}</p>
            <form
              className="mt-4 flex flex-col gap-2"
              onSubmit={(e) => e.preventDefault()}
            >
              <input
                type="email"
                required
                placeholder="Email"
                className="h-10 rounded-sm border-0 bg-white/10 px-3 text-sm text-white outline-none ring-1 ring-white/30 placeholder:text-white/50 focus:ring-2 focus:ring-[#bdbd45]"
              />
              <button
                type="submit"
                className="h-10 rounded-sm bg-[#bdbd45] px-4 text-sm font-bold text-[#1a1a1a] transition-colors hover:bg-[#d2d25e]"
              >
                Subscribe
              </button>
            </form>
          </div>

          <div className="mt-6 rounded-lg border border-[#e5e0d2] bg-white p-5">
            <p className="text-sm font-bold uppercase tracking-wider text-[#7c6d2a]">
              Our Global Reach
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#4a4a4a]">
              {wriGlobalReach}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {wriRegions.map((region) => (
                <a
                  key={region.label}
                  href={region.href}
                  className="rounded-full border border-[#bdbd45] px-3 py-1 text-xs font-semibold text-[#7c6d2a] hover:bg-[#bdbd45] hover:text-[#1a1a1a]"
                >
                  {region.label}
                </a>
              ))}
            </div>
          </div>

          <div className="mt-6">
            <p className="text-sm font-bold uppercase tracking-wider text-[#7c6d2a]">
              How You Can Help
            </p>
            <p className="mt-2 text-sm text-[#4a4a4a]">{wriHowYouCanHelp.description}</p>
            <div className="mt-4 flex flex-col gap-2">
              <a
                href="#donate"
                className="rounded-sm bg-[#7c6d2a] px-4 py-2.5 text-center text-sm font-bold text-white transition-colors hover:bg-[#5d5019]"
              >
                {wriHowYouCanHelp.cta}
              </a>
              <a
                href="#"
                className="rounded-sm border border-[#7c6d2a] px-4 py-2.5 text-center text-sm font-bold text-[#7c6d2a] hover:bg-[#7c6d2a] hover:text-white"
              >
                {wriHowYouCanHelp.secondary}
              </a>
            </div>
          </div>
        </aside>
      </div>

      {/* ── Footer ─────────────────────────────────────────────── */}
      <footer className="bg-[#303030] text-white">
        <div className="mx-auto max-w-[1390px] px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                Main
              </h4>
              <ul className="mt-4 space-y-2">
                {wriFooter.main.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className="text-sm text-white/80 hover:text-white">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
              <h4 className="mt-8 text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                Regions
              </h4>
              <ul className="mt-4 space-y-2">
                {wriFooter.regions.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className="text-sm text-white/80 hover:text-white">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                Topics
              </h4>
              <ul className="mt-4 space-y-2">
                {wriFooter.topics.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className="text-sm text-white/80 hover:text-white">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
              <h4 className="mt-8 text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                Centers
              </h4>
              <ul className="mt-4 space-y-2">
                {wriFooter.centers.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className="text-sm text-white/80 hover:text-white">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                International Websites
              </h4>
              <ul className="mt-4 space-y-2">
                {wriFooter.offices.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-white/80 hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                Additional
              </h4>
              <ul className="mt-4 space-y-2">
                {wriFooter.additional.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className="text-sm text-white/80 hover:text-white">
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-12 flex flex-col items-center justify-between gap-6 border-t border-white/15 pt-8 sm:flex-row">
            <Logo white />
            <div className="flex flex-wrap justify-center gap-2">
              {wriFooter.social.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={link.label}
                  title={link.label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/30 text-xs font-bold text-white/80 transition-colors hover:border-[#bdbd45] hover:text-[#bdbd45]"
                >
                  {link.label.charAt(0)}
                </a>
              ))}
            </div>
          </div>
          <p className="mt-6 text-center text-xs text-white/60">
            © {new Date().getFullYear()} CKI. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}
