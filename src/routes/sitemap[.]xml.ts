import { createFileRoute } from "@tanstack/react-router"
import { ensurePrisma } from "#/db"
import { ARTICLE_STATUS } from "#/lib/domain/article-status"
import { PROJECT_STATUS } from "#/lib/domain/project-status"
import { buildSitemap } from "#/lib/seo"
import type { SitemapEntry } from "#/lib/seo"

const STATIC_ENTRIES: SitemapEntry[] = [{ path: "/" }, { path: "/projects" }, { path: "/research" }, { path: "/about" }]

async function publishedEntries(): Promise<SitemapEntry[]> {
  const prisma = await ensurePrisma()
  const [projects, articles] = await Promise.all([
    prisma.project.findMany({
      where: { status: PROJECT_STATUS.PUBLISHED },
      select: { slug: true, updatedAt: true },
    }),
    prisma.article.findMany({
      where: { status: ARTICLE_STATUS.PUBLISHED },
      select: { slug: true, updatedAt: true },
    }),
  ])
  return [
    ...projects.map((row) => ({ path: `/projects/${row.slug}`, updatedAt: row.updatedAt })),
    ...articles.map((row) => ({ path: `/research/${row.slug}`, updatedAt: row.updatedAt })),
  ]
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        let published: SitemapEntry[] = []
        let complete = true
        try {
          published = await publishedEntries()
        } catch (error) {
          complete = false
          console.error("[seo] sitemap lookup failed", error)
        }
        return new Response(buildSitemap([...STATIC_ENTRIES, ...published]), {
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": complete ? "public, max-age=0, s-maxage=3600" : "no-store",
          },
        })
      },
    },
  },
})
