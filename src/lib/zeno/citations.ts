export const CITATION_HREF = "#zeno-cite-"

export type CitationSegment = { type: "text"; value: string } | { type: "cite"; n: number }

const CITATION_PATTERN = /\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\]/g

export function splitCitations(text: string, count: number): CitationSegment[] {
  const segments: CitationSegment[] = []
  let cursor = 0
  for (const match of text.matchAll(CITATION_PATTERN)) {
    const numbers = match[1].split(",").map((part) => Number(part.trim()))
    if (!numbers.every((n) => n >= 1 && n <= count)) continue
    const before = text.slice(cursor, match.index).trimEnd()
    if (before) segments.push({ type: "text", value: before })
    segments.push(...numbers.map((n) => ({ type: "cite" as const, n })))
    cursor = match.index + match[0].length
  }
  if (cursor < text.length) segments.push({ type: "text", value: text.slice(cursor) })
  return segments
}

export function citedNumbers(markdown: string, count: number): number[] {
  const prose = markdown.replace(/```[\s\S]*?(```|$)/g, " ").replace(/`[^`\n]*`/g, " ")
  const found = splitCitations(prose, count).flatMap((segment) => (segment.type === "cite" ? [segment.n] : []))
  return [...new Set(found)].sort((a, b) => a - b)
}

export type MarkdownNode = {
  type: string
  value?: string
  url?: string
  children?: MarkdownNode[]
}

function transform(node: MarkdownNode, count: number): void {
  if (!node.children || node.type === "link" || node.type === "linkReference") return
  node.children = node.children.flatMap((child): MarkdownNode[] => {
    if (child.type !== "text") {
      transform(child, count)
      return [child]
    }
    return splitCitations(child.value ?? "", count).map((segment) =>
      segment.type === "text"
        ? { type: "text", value: segment.value }
        : {
            type: "link",
            url: `${CITATION_HREF}${segment.n}`,
            children: [{ type: "text", value: String(segment.n) }],
          },
    )
  })
}

export function remarkCitations(options: { count: number }) {
  return (tree: MarkdownNode): void => transform(tree, options.count)
}
