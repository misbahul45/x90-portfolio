import { describe, expect, it } from "vitest"
import { projectPassages, researchPassages, sitePassages } from "#/lib/zeno/corpus"
import { expandQuery, rankPassages, toSources } from "#/lib/zeno/retrieval"

const passages = [
  ...projectPassages({
    slug: "invoice-bot",
    title: "Invoice Bot",
    description: "Reads invoices and posts them to accounting.",
    content: "## Pipeline\nOCR then validation then ledger posting.",
    technologies: ["Python"],
    category: "Automation",
    relatedResearch: [],
  }),
  ...researchPassages({
    slug: "naive-rag",
    title: "Why naive RAG fails",
    excerpt: "Chunking and retrieval failure modes.",
    content: "## Findings\nReranking recovers recall.",
    category: "RAG",
    tags: ["retrieval"],
    relatedProjects: [],
  }),
  ...sitePassages(),
]

const docsFor = (query: string, currentDocId?: string) =>
  rankPassages({ query, passages, currentDocId }).map((entry) => entry.passage.docId)

describe("rankPassages", () => {
  it("puts the matching document first", () => {
    expect(docsFor("how does invoice processing work")[0]).toBe("project:invoice-bot")
    expect(docsFor("reranking recall")[0]).toBe("research:naive-rag")
  })

  it("understands Indonesian questions through the glossary", () => {
    expect(expandQuery("layanan apa saja?")).toContain("service")
    expect(docsFor("layanan apa saja?").filter((id) => id.startsWith("service:")).length).toBeGreaterThan(2)
    expect(docsFor("bagaimana cara hubungi kalian")).toContain("contact")
  })

  it("surfaces every kind the visitor asks about", () => {
    expect(docsFor("what research is published?")).toContain("research:naive-rag")
    expect(docsFor("list your projects")).toContain("project:invoice-bot")
  })

  it("prefers the page being read for vague questions", () => {
    expect(docsFor("explain this", "research:naive-rag")[0]).toBe("research:naive-rag")
  })

  it("never lets one document take more than two slots", () => {
    const ids = docsFor("invoice pipeline OCR ledger accounting")
    expect(ids.filter((id) => id === "project:invoice-bot").length).toBeLessThanOrEqual(2)
  })

  it("falls back to overview and services when nothing matches", () => {
    const ids = docsFor("zzzz qqqq")
    expect(ids).toContain("lab:overview")
    expect(ids.length).toBeGreaterThan(0)
  })

  it("includes the contact form and the current project for a scoping question", () => {
    const docs = docsFor("Bisa buat sistem serupa untuk kami?", "project:invoice-bot")
    expect(docs).toContain("contact")
    expect(docs).toContain("project:invoice-bot")
  })

  it("retrieves an explicitly connected page for a related-work question", () => {
    const ranked = rankPassages({
      query: "Which research relates to it?",
      passages,
      currentDocId: "project:invoice-bot",
      relatedDocIds: ["research:naive-rag"],
      limit: 2,
    })
    expect(ranked.map(({ passage }) => passage.docId)).toContain("research:naive-rag")
  })

  it("numbers sources from one", () => {
    const sources = toSources(rankPassages({ query: "invoice", passages }))
    expect(sources.map((source) => source.n)).toEqual(sources.map((_, index) => index + 1))
  })
})
