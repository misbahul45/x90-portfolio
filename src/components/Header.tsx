import { Link } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { Github, Menu } from "lucide-react"
import { Button } from "#/components/ui/button"
import { ProfileIcon } from "#/components/ProfileIcon"
import { ThemeToggle } from "#/components/ThemeToggle"
import { XninetzyLogo } from "#/components/XninetzyLogo"
import { outlinePillClass } from "#/components/deepmind/styles"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "#/components/ui/sheet"
import { LAB_PROFILES } from "#/lib/domain/profiles"
import { cn } from "#/lib/utils"

type NavItem =
  | { kind: "page"; to: "/projects" | "/research" | "/about"; label: string }
  | { kind: "section"; hash: string; label: string }

const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { kind: "page", to: "/projects", label: "Work" },
  { kind: "page", to: "/research", label: "Research" },
  { kind: "section", hash: "services", label: "Services" },
  { kind: "page", to: "/about", label: "About" },
  { kind: "section", hash: "contact", label: "Contact" },
]

const linkClass =
  "inline-flex h-9 items-center rounded-full px-3.5 text-[15px] font-medium text-[var(--lab-ink-soft)] no-underline transition-colors hover:bg-[rgb(var(--lab-fx-ink)/0.08)] hover:text-[var(--lab-ink)]"

const activeLinkClass = "bg-[rgb(var(--lab-fx-ink)/0.1)] text-[var(--lab-ink)]"

const SCROLLED_OFFSET = 24
const SCROLLING_IDLE_MS = 700

function NavLink({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  if (item.kind === "section") {
    return (
      <Link to="/" hash={item.hash} onClick={onNavigate} className={linkClass}>
        {item.label}
      </Link>
    )
  }
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      className={linkClass}
      activeProps={{ className: cn(linkClass, activeLinkClass) }}
    >
      {item.label}
    </Link>
  )
}

function Wordmark({ size }: { size: number }) {
  return (
    <>
      <XninetzyLogo size={size} variant="mark" />
      <span className="text-[17px] font-medium tracking-tight text-[var(--lab-ink)]">
        X90 Labs
      </span>
    </>
  )
}

export default function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [scrolling, setScrolling] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let idleTimer = 0
    const onScroll = () => {
      setScrolled(window.scrollY > SCROLLED_OFFSET)
      setScrolling(true)
      window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(() => setScrolling(false), SCROLLING_IDLE_MS)
    }
    setScrolled(window.scrollY > SCROLLED_OFFSET)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.clearTimeout(idleTimer)
    }
  }, [])

  return (
    <header
      data-scrolled={scrolled}
      data-scrolling={scrolling}
      className="site-header-wrap fixed inset-x-0 top-0 z-50 flex justify-center"
    >
      <div className="site-header">
        <div className="site-header-bar">
          <Link
            to="/"
            aria-label="X90 Labs home"
            className="flex items-center gap-2.5 no-underline hover:text-[var(--lab-ink)]"
          >
            <Wordmark size={28} />
          </Link>

          <nav aria-label="Main" className="hidden items-center md:flex">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.label} item={item} />
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="hidden size-10 rounded-full text-[var(--lab-ink-soft)] hover:bg-transparent hover:text-[var(--lab-orange)] sm:inline-flex"
            >
              <a
                href="https://github.com/X90-labs"
                target="_blank"
                rel="noreferrer"
                aria-label="X90 Labs on GitHub"
              >
                <Github aria-hidden />
              </a>
            </Button>

            {LAB_PROFILES.map((profile) => (
              <Button
                key={profile.key}
                asChild
                variant="ghost"
                size="icon"
                className="hidden size-10 rounded-full text-[var(--lab-ink-soft)] hover:bg-transparent hover:text-[var(--lab-orange)] lg:inline-flex"
              >
                <a href={profile.url} target="_blank" rel="noreferrer" aria-label={`X90 Labs on ${profile.name}`}>
                  <ProfileIcon profile={profile.key} className={profile.key === "kaggle" ? "size-6" : "size-5"} />
                </a>
              </Button>
            ))}

            <ThemeToggle />

            <Button asChild variant="outline" className={cn(outlinePillClass, "hidden h-10 sm:inline-flex")}>
              <Link to="/" hash="contact">
                Start a brief
              </Link>
            </Button>

            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Open menu"
                  className="size-10 rounded-full text-[var(--lab-ink)] hover:bg-transparent hover:text-[var(--lab-orange)] md:hidden"
                >
                  <Menu aria-hidden />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-[min(88vw,22rem)] border-l border-[var(--lab-line)] bg-[var(--lab-bg)]"
              >
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2.5">
                    <Wordmark size={26} />
                  </SheetTitle>
                </SheetHeader>
                <nav aria-label="Mobile" className="mt-6 flex flex-col px-4">
                  {NAV_ITEMS.map((item) => (
                    <div key={item.label} className="border-t border-[var(--lab-line)] py-1 text-2xl">
                      <NavLink item={item} onNavigate={() => setOpen(false)} />
                    </div>
                  ))}
                </nav>
                <div className="mt-auto flex flex-col gap-3 p-4">
                  <ul className="flex flex-wrap gap-x-6">
                    {LAB_PROFILES.map((profile) => (
                      <li key={profile.key}>
                        <a
                          href={profile.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 items-center gap-2 text-[15px] text-[var(--lab-ink-soft)] no-underline hover:text-[var(--lab-orange)]"
                        >
                          <ProfileIcon profile={profile.key} className="size-5" />
                          {profile.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                  <Button asChild variant="outline" className={outlinePillClass}>
                    <Link to="/" hash="contact" onClick={() => setOpen(false)}>
                      Start a brief
                    </Link>
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  )
}
