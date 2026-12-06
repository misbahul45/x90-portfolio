import { createFileRoute, Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import {
  LayoutDashboard,
  FileText,
  FolderGit2,
  Users,
  Inbox,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink,
  Hash,
  FlaskConical,
} from "lucide-react"
import { authClient } from "#/lib/auth-client"
import { ThemeToggle } from "#/components/ThemeToggle"
import { Button } from "#/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "#/components/ui/sheet"
import { ROUTES } from "#/lib/domain/routes"
import { cn } from "#/lib/utils"
import { NOINDEX_META } from "#/lib/seo"

type AdminSession = { user: { id: string; email: string; role?: string | null } }

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin | X90 Labs" }, NOINDEX_META] }),
  component: AdminLayout,
})

type AdminNavItem = {
  to: string
  label: string
  icon: typeof LayoutDashboard
  match?: "exact" | "prefix"
}

const ADMIN_NAV: AdminNavItem[] = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, match: "exact" },
  { to: "/admin/articles", label: "Research", icon: FileText },
  { to: "/admin/projects", label: "Projects", icon: FolderGit2 },
  { to: "/admin/lab", label: "Lab", icon: FlaskConical },
  { to: "/admin/team", label: "Team", icon: Users },
  { to: "/admin/briefs", label: "Briefs", icon: Inbox },
  { to: "/admin/feedback", label: "Feedback", icon: Inbox },
  { to: "/admin/categories", label: "Categories", icon: FolderGit2 },
  { to: "/admin/tags", label: "Tags", icon: Hash },
]

function AdminLayout() {
  const [desktopOpen, setDesktopOpen] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { data, isPending } = authClient.useSession()
  const user = data?.user as AdminSession["user"] | undefined
  const isLoginRoute = location.pathname === "/admin/login"
  const authorized = user?.role === "ADMIN"

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 48rem)")
    const closeOnDesktop = (): void => {
      if (desktop.matches) setMobileOpen(false)
    }
    desktop.addEventListener("change", closeOnDesktop)
    return () => desktop.removeEventListener("change", closeOnDesktop)
  }, [])

  useEffect(() => {
    if (isLoginRoute || isPending || authorized) return
    void navigate({ to: "/admin/login" })
  }, [isLoginRoute, isPending, authorized, navigate])

  async function handleSignOut() {
    await authClient.signOut()
    await navigate({ to: ROUTES.HOME })
  }

  if (isLoginRoute) return <Outlet />

  if (isPending || !authorized || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-[var(--lab-ink)]">
        <p className="dm-body">{isPending ? "Checking your session…" : "Redirecting to sign in…"}</p>
      </div>
    )
  }

  return (
    <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
      <div className="flex min-h-screen text-[var(--lab-ink)]">
        <aside
          id="admin-sidebar"
          aria-label="Admin sidebar"
          className={cn(
            "sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-[var(--lab-line)] bg-[var(--lab-bg)]",
            desktopOpen && "md:flex",
          )}
        >
          <AdminSidebar email={user.email} />
        </aside>
        <SheetContent
          side="left"
          aria-describedby={undefined}
          className="h-dvh w-[min(18rem,85vw)] gap-0 border-[var(--lab-line)] bg-[var(--lab-bg)] p-0 text-[var(--lab-ink)] motion-reduce:animate-none md:hidden"
        >
          <SheetTitle className="sr-only">Admin navigation</SheetTitle>
          <AdminSidebar email={user.email} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <AdminTopbar
            desktopOpen={desktopOpen}
            onToggleSidebar={() => setDesktopOpen((open) => !open)}
            onSignOut={handleSignOut}
          />

          <main className="flex-1 overflow-x-hidden">
            <div className="mx-auto w-full max-w-[1240px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </Sheet>
  )
}

function AdminSidebar({
  email,
  onNavigate,
}: {
  email: string
  onNavigate?: () => void
}) {
  return (
    <>
      <div className="flex h-16 shrink-0 items-center border-b border-[var(--lab-line)] px-5">
        <Link
          to={ROUTES.ADMIN}
          onClick={onNavigate}
          className="text-[17px] font-medium tracking-tight text-[var(--lab-ink)] no-underline hover:text-[var(--lab-ink)]"
        >
          X90 Admin
        </Link>
      </div>

      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-6">
        <ul className="space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  onClick={onNavigate}
                  activeOptions={{ exact: item.match === "exact" }}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] text-[var(--lab-ink-soft)] no-underline transition-colors hover:bg-[var(--lab-card)] hover:text-[var(--lab-ink)]"
                  activeProps={{
                    className:
                      "bg-[var(--lab-card)] text-[var(--lab-ink)] hover:text-[var(--lab-ink)]",
                  }}
                >
                  <Icon className="size-4" aria-hidden />
                  <span>{item.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>

        <ul className="mt-8 space-y-1 border-t border-[var(--lab-line)] pt-6">
          {[
            { to: ROUTES.HOME, label: "View site" },
            { to: ROUTES.RESEARCH, label: "Research" },
            { to: ROUTES.PROJECTS, label: "Projects" },
          ].map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                onClick={onNavigate}
                className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[15px] text-[var(--lab-ink-soft)] no-underline transition-colors hover:bg-[var(--lab-card)] hover:text-[var(--lab-ink)]"
              >
                <span>{item.label}</span>
                <ExternalLink className="size-3.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t border-[var(--lab-line)] p-4">
        <p className="text-sm text-[var(--lab-ink-soft)]">Signed in as</p>
        <p className="mt-1 truncate text-[15px] text-[var(--lab-ink)]">{email}</p>
      </div>
    </>
  )
}

function AdminTopbar({
  desktopOpen,
  onToggleSidebar,
  onSignOut,
}: {
  desktopOpen: boolean
  onToggleSidebar: () => void
  onSignOut: () => void
}) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--lab-line)] bg-[var(--lab-bg)]/85 px-4 backdrop-blur-md sm:px-6">
      <SheetTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="md:hidden" aria-label="Open sidebar">
          <PanelLeftOpen className="size-5" aria-hidden />
        </Button>
      </SheetTrigger>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="hidden md:inline-flex"
        onClick={onToggleSidebar}
        aria-controls="admin-sidebar"
        aria-expanded={desktopOpen}
        aria-label={desktopOpen ? "Close sidebar" : "Open sidebar"}
      >
        {desktopOpen ? <PanelLeftClose className="size-5" aria-hidden /> : <PanelLeftOpen className="size-5" aria-hidden />}
      </Button>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <Button
          variant="outline"
          className="rounded-full border-[var(--lab-line-strong)] bg-transparent text-[var(--lab-ink)] shadow-none hover:border-[var(--lab-orange)] hover:bg-[var(--lab-orange-soft)] hover:text-[var(--lab-orange)]"
          onClick={onSignOut}
        >
          <LogOut aria-hidden />
          Sign out
        </Button>
      </div>
    </header>
  )
}
