import { describe, expect, it } from "vitest"
import { getPaperHeadings, paperBody, readPaper, writePaper } from "#/lib/domain/article-paper"
import { researchPassages } from "#/lib/zeno/corpus"

describe("research paper format", () => {
  it("round-trips Markdown and leaves existing rich-text documents untouched", () => {
    const markdown = "# Paper title\n\n## Abstract\nOne result."
    expect(readPaper(writePaper(markdown))).toBe(markdown)
    expect(readPaper('{"type":"doc","content":[]}')).toBeNull()
    expect(paperBody(markdown)).toBe("## Abstract\nOne result.")
  })

  it("assigns distinct heading anchors and ignores fenced headings", () => {
    const markdown = "## Results\n```md\n## Example only\n```\n## Results\n## Results 2"
    expect(getPaperHeadings(markdown).map(({ id, line }) => [id, line])).toEqual([
      ["results", 1],
      ["results-2", 5],
      ["results-2-2", 6],
    ])
  })

  it("keeps late paper sections available to Zeno at the public heading URL", () => {
    const body = Array.from({ length: 18 }, (_, index) => `## ${index + 1}. Section\nStudy notes.`).join("\n")
    const passages = researchPassages({
      slug: "evaluation",
      title: "Evaluation",
      excerpt: "An exploratory evaluation.",
      content: writePaper(`# Evaluation\n${body}\n## Limitations\nThe reserved test was not run.`),
      category: null,
      tags: [],
      relatedProjects: [],
    })
    expect(passages.at(-1)).toMatchObject({
      section: "Limitations",
      url: "/research/evaluation#limitations",
      text: "The reserved test was not run.",
    })
  })
})
