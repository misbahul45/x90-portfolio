import { env } from "#/env"

export const SITE_NAME = "X90 Labs"
export const SITE_URL = (env.VITE_SITE_URL ?? "https://x90-portfolio.vercel.app").replace(/\/+$/, "")
export const DEFAULT_TITLE = "X90 Labs | Software House for AI, Automation, Web and Mobile"
export const DEFAULT_DESCRIPTION =
  "X90 Labs is a software house and engineering lab that builds AI assistants, agentic systems, workflow automation, web and mobile products that run in production."
export const DEFAULT_IMAGE = "/og-image.png"
export const NOINDEX_META = { name: "robots", content: "noindex, nofollow" }

const DESCRIPTION_MAX = 160

export function cleanTitle(value: string): string {
  return value.replace(/\s*[—–]\s*/g, " | ").replace(/\s+/g, " ").trim()
}

export function pageTitle(page: string): string {
  return `${cleanTitle(page)} | ${SITE_NAME}`
}

export function clipDescription(value: string): string {
  const text = value.replace(/\s+/g, " ").trim()
  if (!text) return DEFAULT_DESCRIPTION
  if (text.length <= DESCRIPTION_MAX) return text
  const window = text.slice(0, DESCRIPTION_MAX - 1)
  const space = window.lastIndexOf(" ")
  return `${window.slice(0, space > 0 ? space : window.length).replace(/[\s,;:.]+$/, "")}…`
}

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`
}

function shareImage(image: string | null | undefined): string {
  return absoluteUrl(image && !image.startsWith("data:") ? image : DEFAULT_IMAGE)
}

export function jsonLdScript(data: Record<string, unknown>): { type: string; children: string } {
  return {
    type: "application/ld+json",
    children: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c"),
  }
}

export function breadcrumbs(trail: Array<{ name: string; path: string }>): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.name,
      item: absoluteUrl(entry.path),
    })),
  }
}

export function buildSeo(input: {
  title: string
  description: string
  path: string
  type?: "website" | "article"
  image?: string | null
  structured?: Array<Record<string, unknown>>
}) {
  const title = cleanTitle(input.title)
  const description = clipDescription(input.description)
  const url = absoluteUrl(input.path)
  const image = shareImage(input.image)
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:type", content: input.type ?? "website" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:image", content: image },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: (input.structured ?? []).map(jsonLdScript),
  }
}

export type SitemapEntry = { path: string; updatedAt?: Date | string | null }

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

export function buildSitemap(entries: SitemapEntry[]): string {
  const urls = entries.map((entry) => {
    const modified = entry.updatedAt ? new Date(entry.updatedAt) : null
    const lastmod =
      modified && !Number.isNaN(modified.getTime()) ? `<lastmod>${modified.toISOString().slice(0, 10)}</lastmod>` : ""
    return `  <url><loc>${escapeXml(absoluteUrl(entry.path))}</loc>${lastmod}</url>`
  })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`
}
