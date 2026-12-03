import { describe, expect, it } from "vitest"
import {
  DEFAULT_TITLE,
  SITE_URL,
  buildSeo,
  buildSitemap,
  clipDescription,
  jsonLdScript,
  pageTitle,
} from "#/lib/seo"

describe("titles", () => {
  it("never keeps an em dash or en dash", () => {
    expect(pageTitle("RAG — a study – part 2")).toBe("RAG | a study | part 2 | X90 Labs")
    expect(DEFAULT_TITLE).not.toMatch(/[—–]/)
  })
})

describe("descriptions", () => {
  it("clips at a word boundary within 160 characters", () => {
    const clipped = clipDescription("word ".repeat(80))
    expect(clipped.length).toBeLessThanOrEqual(160)
    expect(clipped.endsWith("word…")).toBe(true)
  })
})

describe("buildSeo", () => {
  it("emits an absolute canonical and share image", () => {
    const seo = buildSeo({ title: "About | X90 Labs", description: "Who we are.", path: "/about" })
    expect(seo.links).toEqual([{ rel: "canonical", href: `${SITE_URL}/about` }])
    expect(seo.meta).toContainEqual({ property: "og:image", content: `${SITE_URL}/og-image.png` })
  })

  it("escapes closing tags inside structured data", () => {
    expect(jsonLdScript({ name: "</script><script>" }).children).not.toContain("</script>")
  })
})

describe("sitemap", () => {
  it("lists absolute escaped URLs with the modification date", () => {
    const xml = buildSitemap([{ path: "/research/a&b", updatedAt: "2026-12-01T10:00:00Z" }, { path: "/" }])
    expect(xml).toContain(`<loc>${SITE_URL}/research/a&amp;b</loc><lastmod>2026-12-01</lastmod>`)
    expect(xml).toContain(`<loc>${SITE_URL}/</loc></url>`)
  })
})
