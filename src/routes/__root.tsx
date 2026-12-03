import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
  useRouterState,
} from "@tanstack/react-router"
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools"
import { TanStackDevtools } from "@tanstack/react-devtools"
import { BackgroundRoot } from "#/components/background/BackgroundRoot"
import Footer from "#/components/Footer"
import Header from "#/components/Header"

import TanStackQueryProvider from "#/integrations/tanstack-query/root-provider"

import TanStackQueryDevtools from "#/integrations/tanstack-query/devtools"

import appCss from "#/styles.css?url"
import { THEME_COLORS, THEME_INIT_SCRIPT } from "#/lib/theme"
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_NAME } from "#/lib/seo"

import type { QueryClient } from "@tanstack/react-query"
import { ZenoLauncher } from "#/components/zeno/ZenoLauncher"
import { IntroOverlay } from "#/components/intro/IntroOverlay"
import { INTRO_INIT_SCRIPT } from "#/lib/intro/intro-state"

interface MyRouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: DEFAULT_TITLE },
      { name: "description", content: DEFAULT_DESCRIPTION },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { name: "theme-color", content: THEME_COLORS.light },
      { name: "color-scheme", content: "light dark" },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:locale", content: "en_US" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "X90 Labs, software house and lab" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "icon", type: "image/png", href: "/logo192.png", sizes: "192x192" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "stylesheet", href: appCss },
    ],
    scripts: [{ children: THEME_INIT_SCRIPT }, { children: INTRO_INIT_SCRIPT }],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  const currentPath = useRouterState({ select: (state) => state.location.pathname })
  const isAdminRoute = currentPath.startsWith("/admin")
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="font-sans antialiased [overflow-wrap:anywhere]">
        <TanStackQueryProvider>
          {isAdminRoute ? null : <IntroOverlay />}
          {isAdminRoute ? null : <BackgroundRoot />}
          {isAdminRoute ? null : <Header />}
          {children}
          {isAdminRoute ? null : <Footer />}
          {isAdminRoute ? null : <ZenoLauncher currentPath={currentPath} />}
          <TanStackDevtools
            config={{
              position: "middle-right",
            }}
            plugins={[
              {
                name: "Tanstack Router",
                render: <TanStackRouterDevtoolsPanel />,
              },
              TanStackQueryDevtools,
            ]}
          />
        </TanStackQueryProvider>
        <Scripts />
      </body>
    </html>
  )
}
