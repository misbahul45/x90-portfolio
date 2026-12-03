import { describe, expect, it } from "vitest"
import { chunkText, projectPassages, sitePassages, splitSections, teamPassages } from "#/lib/zeno/corpus"

const richContent = JSON.stringify({
  type: "doc",
  content: [
    { type: "paragraph", content: [{ type: "text", text: "Intro text." }] },
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "System Design" }] },
    {
      type: "bulletList",
      content: [
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Queue workers" }] }] },
        { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Vector index" }] }] },
      ],
    },
  ],
})

describe("splitSections", () => {
  it("splits rich documents at headings and keeps only readable text", () => {
    expect(splitSections(richContent)).toEqual([
      { heading: null, anchor: null, text: "Intro text." },
      { heading: "System Design", anchor: "system-design", text: "Queue workers Vector index" },
    ])
  })

  it("handles plain markdown without anchors", () => {
    expect(splitSections("## Method\nWe measured recall.")).toEqual([
      { heading: "Method", anchor: null, text: "We measured recall." },
    ])
  })
})

describe("chunkText", () => {
  it("keeps every word and respects the limit", () => {
    const text = Array.from({ length: 80 }, (_, index) => `Sentence number ${index}.`).join(" ")
    const chunks = chunkText(text, 200)
    expect(chunks.every((chunk) => chunk.length <= 200)).toBe(true)
    expect(chunks.join(" ")).toBe(text)
  })
})

describe("passages", () => {
  it("links project sections to their page anchor", () => {
    const passages = projectPassages({
      slug: "agent-runtime",
      title: "Agent Runtime",
      description: "Runs agents.",
      content: richContent,
      technologies: ["Postgres"],
      category: "Agentic",
      relatedResearch: ["Why naive RAG fails"],
    })
    expect(passages[0]).toMatchObject({ id: "project:agent-runtime#0", url: "/projects/agent-runtime", section: null })
    expect(passages[0].text).toContain("Stack: Postgres.")
    expect(passages.at(-1)?.url).toBe("/projects/agent-runtime#system-design")
  })

  it("covers services, process, pipelines and contact without a database", () => {
    const docs = new Set(sitePassages().map((passage) => passage.docId))
    for (const id of ["lab:overview", "service:automation", "process", "pipeline:delivery", "contact", "stack"]) {
      expect(docs.has(id)).toBe(true)
    }
  })

  it("returns nothing for an empty team", () => {
    expect(teamPassages([])).toEqual([])
  })
})
