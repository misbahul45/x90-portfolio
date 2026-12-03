import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { ZenoMarkdown } from "#/components/zeno/ZenoMarkdown"
import type { ZenoSource } from "#/lib/zeno/types"

const sources: ZenoSource[] = [
  { n: 1, id: "a#0", kind: "lab", title: "Process", section: null, excerpt: "Brief to ship.", url: "/#process" },
]

const render = (source: string, streaming = false): string =>
  renderToStaticMarkup(createElement(ZenoMarkdown, { source, sources, streaming, onNavigate: () => {} }))

describe("ZenoMarkdown", () => {
  it("renders GFM tables, nested lists and text after a code block", () => {
    const html = render("| a | b |\n|---|---|\n| 1 | 2 |\n\n```ts\nconst a = 1\n```\n\n- one\n  - two\n\nAfter the code.")
    expect(html).toContain("<table")
    expect(html.match(/<ul/g)?.length).toBe(2)
    expect(html).toContain("After the code.")
  })

  it("does not double escape punctuation", () => {
    const html = render("Zeno's R&D")
    expect(html).toContain("Zeno&#x27;s R&amp;D")
    expect(html).not.toContain("&amp;#")
  })

  it("turns known citation markers into source buttons", () => {
    const html = render("We scope first [1] and not [7].")
    expect(html).toContain('aria-label="Source 1: Process"')
    expect(html).toContain("[7]")
  })

  it("draws mermaid flowcharts and waits while the block is still streaming", () => {
    expect(render("```mermaid\nflowchart TD\n A[Brief] --> B[Ship]\n```")).toContain("Brief leads to Ship")
    expect(render("```mermaid\nflowchart TD\n A[Brief] --> ", true)).toContain("Drawing the flow")
  })

  it("only links URLs that are real sources and drops images", () => {
    const html = render("[bad](https://evil.example) [js](javascript:alert(1)) ![pixel](https://evil.example/p.png)")
    expect(html).not.toContain("href=")
    expect(html).not.toContain("<img")
  })
})
