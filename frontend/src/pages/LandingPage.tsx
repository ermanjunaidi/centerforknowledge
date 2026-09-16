import { useState } from "react"
import { Link } from "react-router"
import { Menu, Search, X } from "lucide-react"
import logocki from "@/assets/logocki.jpeg"
import { useAuth } from "@/context/AuthContext"
import {
  ckiSite,
  ckiNav,
  ckiSecondaryNav,
  ckiDonate,
  ckiQuickLinks,
  ckiWhatWeDo,
  ckiTopics,
  ckiOtherTopics,
  ckiProjectsIntro,
  ckiProjects,
  ckiGlobalReach,
  ckiRegions,
  ckiResources,
  ckiHowYouCanHelp,
  ckiStayInformed,
  ckiFooter,
} from "@/data/wriData"

// Palette extracted from the live CKI site + "halaman depan" design mockup.
// Colors used inline: olive dark #303e2c, gold #bdbd45, deep olive #7c6d2a,
// muted olive #8f8e6d, cream #f4f0e4, ink #1a1a1a, footer #303030.
// All navigation is intentionally unlinked (static frontend clone).

function Logo({ white = false }: { white?: boolean }) {
  return (
    <div className="flex cursor-default items-center gap-2">
      <img
        src={logocki}
        alt={ckiSite.name}
        className={white ? "h-10 w-auto rounded-sm bg-white p-1" : "h-9 w-auto"}
      />
      <div className="flex flex-col items-start leading-tight text-left">
        <span
          className={
            white
              ? "text-[11px] font-bold uppercase tracking-[0.08em] text-white"
              : "text-[11px] font-bold uppercase tracking-[0.08em] text-[#7c6d2a]"
          }
        >
          Center of Knowledge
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
    <h2 className="flex items-center gap-3 text-xl font-bold uppercase tracking-[0.14em] text-[#7c6d2a]">
      <span className="h-px w-8 bg-[#bdbd45]" />
      {children}
    </h2>
  )
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <div className="flex min-h-svh flex-col bg-white font-sans text-[#1a1a1a] antialiased">
      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-[#e5e0d2] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-[76px] max-w-[1390px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Logo />

          <nav className="hidden cursor-default items-center gap-7 xl:flex">
            {ckiNav.map((item) => (
              <span
                key={item.label}
                className="text-[15px] font-semibold text-[#4a4a4a]"
              >
                {item.label}
              </span>
            ))}
            <span className="h-5 w-px bg-[#e5e0d2]" />
            {ckiSecondaryNav.map((item) => (
              <span
                key={item.label}
                className="text-[15px] font-semibold text-[#4a4a4a]"
              >
                {item.label}
              </span>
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
              {ckiDonate.label}
            </span>
            <button
              type="button"
              className="cursor-pointer lg:hidden"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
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
          <div className="border-t border-[#e5e0d2] bg-white px-4 py-4 lg:hidden">
            <div className="flex cursor-default flex-col gap-3">
              {ckiNav.map((item) => (
                <span
                  key={item.label}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-semibold text-[#1a1a1a]"
                >
                  {item.label}
                </span>
              ))}
              {ckiSecondaryNav.map((item) => (
                <span
                  key={item.label}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-semibold text-[#4a4a4a]"
                >
                  {item.label}
                </span>
              ))}
              <div className="mt-2 flex flex-col gap-2 border-t border-[#e5e0d2] pt-3">
                {ckiQuickLinks.map((item) => (
                  <span
                    key={item.label}
                    onClick={() => setMobileOpen(false)}
                    className={
                      item.button
                        ? "block rounded-sm bg-[#7c6d2a] px-4 py-2 text-center text-sm font-bold text-white"
                        : "block rounded-sm px-4 py-2 text-sm font-semibold text-[#4a4a4a]"
                    }
                  >
                    {item.label}
                  </span>
                ))}
              </div>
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

      {/* ── Hero ───────────────────────────────────────────────── */}
      <section className="bg-[#f4f0e4]">
        <div className="mx-auto max-w-[1390px] px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#7c6d2a]">
            {ckiSite.heroIntro}
          </p>
          <h1 className="mt-4 max-w-3xl font-serif text-3xl font-semibold leading-tight text-[#1a1a1a] sm:text-4xl lg:text-[2.75rem]">
            {ckiSite.heroTitleStart}
            <span className="text-[#7c6d2a]">{ckiSite.heroTitleLink}</span>
            {ckiSite.heroTitleEnd}
          </h1>
        </div>
      </section>

      {/* ── What We Do + Topics ────────────────────────────────── */}
      <section id="topics" className="mx-auto max-w-[1390px] px-4 py-14 sm:px-6 lg:px-8">
        <SectionLabel>Apa Yang Kita Lakukan</SectionLabel>
        <p className="mt-5 max-w-4xl text-lg leading-relaxed text-[#4a4a4a] sm:text-xl">
          {ckiWhatWeDo}
        </p>
        <div className="mt-8 grid cursor-default grid-cols-1 gap-4 sm:grid-cols-3">
          {ckiTopics.map((topic) => (
            <div
              key={topic.name}
              className="relative flex h-52 flex-col justify-end overflow-hidden rounded-md"
            >
              <img
                src={topic.image}
                alt={topic.alt}
                className="absolute inset-0 h-full w-full object-cover"
              />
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
          {ckiOtherTopics.map((topic) => (
            <span
              key={topic.label}
              className="text-sm font-semibold text-[#7c6d2a]"
            >
              {topic.label}
            </span>
          ))}
        </div>
      </section>

      {/* ── Projects ───────────────────────────────────────────── */}
      <section id="initiatives" className="bg-[#f4f0e4]">
        <div className="mx-auto max-w-[1390px] px-4 py-14 sm:px-6 lg:px-8">
          <SectionLabel>Program &amp; Inisiatif</SectionLabel>
          <p className="mt-5 max-w-4xl text-lg font-medium leading-relaxed text-[#4a4a4a] sm:text-xl">
            {ckiProjectsIntro}
          </p>
          <div className="mt-8 grid cursor-default gap-6 sm:grid-cols-2">
            {ckiProjects.map((item) => (
              <div
                key={item.title}
                className="flex flex-col overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-[#e5e0d2]"
              >
                <div className="overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.alt}
                    className="h-44 w-full object-cover sm:h-48"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-bold leading-snug text-[#1a1a1a]">
                    {item.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4a4a4a]">
                    {item.description}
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
            <SectionLabel>{ckiGlobalReach.title}</SectionLabel>
            <p className="mt-4 text-[15px] leading-relaxed text-[#4a4a4a]">
              {ckiGlobalReach.intro}
            </p>
            <div className="mt-6 flex cursor-default flex-wrap gap-2.5">
              {ckiRegions.map((region) => (
                <span
                  key={region.label}
                  className="rounded-full border border-[#7c6d2a] px-4 py-1.5 text-sm font-semibold text-[#7c6d2a]"
                >
                  {region.label}
                </span>
              ))}
            </div>
          </div>
          <div className="overflow-hidden rounded-lg bg-[#f4f0e4] p-4 ring-1 ring-[#e5e0d2] sm:p-6">
            <img
              src={ckiGlobalReach.mapImage}
              alt={ckiGlobalReach.mapAlt}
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
            {ckiResources.map((item) => (
              <div
                key={item.title}
                className="flex flex-col rounded-lg bg-white p-5 shadow-sm ring-1 ring-[#e5e0d2]"
              >
                <span className="text-xs font-bold uppercase tracking-wider text-[#7c6d2a]">
                  {item.tag}
                </span>
                <h3 className="mt-3 flex-1 text-base font-bold leading-snug text-[#1a1a1a]">
                  {item.title}
                </h3>
                <div className="mt-4 flex items-center gap-2 text-xs text-[#8f8e6d]">
                  <span className="font-semibold text-[#7c6d2a]">{item.type}</span>
                  <span>·</span>
                  <span>{item.date}</span>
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
                {ckiHowYouCanHelp.title}
              </h3>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">
                {ckiHowYouCanHelp.description}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <span className="cursor-default rounded-sm bg-[#bdbd45] px-5 py-2.5 text-sm font-bold text-[#1a1a1a]">
                  {ckiHowYouCanHelp.cta}
                </span>
                <span className="cursor-default rounded-sm border border-white/50 px-5 py-2.5 text-sm font-bold text-white">
                  {ckiHowYouCanHelp.secondary}
                </span>
              </div>
            </div>
            <div>
              <h3 className="text-xl font-bold uppercase tracking-wider text-[#bdbd45]">
                {ckiStayInformed.title}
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
                  {ckiStayInformed.submit}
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
                {ckiFooter.main.map((link) => (
                  <li key={link.label}>
                    <span className="text-sm text-white/80">{link.label}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                Our Work
              </h4>
              <p className="mt-4 text-sm font-semibold text-white/80">
                {ckiFooter.ourWork.label}
              </p>
              <ul className="mt-3 space-y-2">
                {ckiFooter.regions.map((link) => (
                  <li key={link.label}>
                    <span className="text-sm text-white/80">{link.label}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                Topics &amp; Centers
              </h4>
              <ul className="mt-4 space-y-2">
                {ckiFooter.topics.map((link) => (
                  <li key={link.label}>
                    <span className="text-sm text-white/80">{link.label}</span>
                  </li>
                ))}
              </ul>
              <ul className="mt-4 space-y-2 border-t border-white/10 pt-4">
                {ckiFooter.centers.map((link) => (
                  <li key={link.label}>
                    <span className="text-sm text-white/80">{link.label}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                International Websites
              </h4>
              <ul className="mt-4 space-y-2">
                {ckiFooter.offices.map((link) => (
                  <li key={link.label}>
                    <span className="text-sm text-white/80">{link.label}</span>
                  </li>
                ))}
              </ul>
              <h4 className="mt-8 text-sm font-bold uppercase tracking-wider text-[#bdbd45]">
                Additional
              </h4>
              <ul className="mt-4 space-y-2">
                {ckiFooter.additional.map((link) => (
                  <li key={link.label}>
                    <span className="text-sm text-white/80">{link.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-6 border-t border-white/15 py-8 sm:flex-row">
            <Logo white />
            <p className="text-center text-xs text-white/60">
              © {new Date().getFullYear()} {ckiSite.copyright}. All rights
              reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
