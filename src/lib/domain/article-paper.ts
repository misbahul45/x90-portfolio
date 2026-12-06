import { slugifyAnchor } from "#/lib/slug"

export type PaperHeading = { title: string; id: string; line: number; level: number }

export function writePaper(markdown: string): string {
  return JSON.stringify({ type: "markdown", source: markdown })
}

export function readPaper(content: string): string | null {
  if (!content.trimStart().startsWith("{")) return null
  try {
    const value: unknown = JSON.parse(content)
    if (typeof value === "object" && value !== null && "type" in value && value.type === "markdown" && "source" in value && typeof value.source === "string") {
      return value.source
    }
  } catch {
    return null
  }
  return null
}

export function paperBody(markdown: string): string {
  return markdown.replace(/^\s*#\s+[^\r\n]+(?:\r?\n|$)/, "").trimStart()
}

export function getPaperHeadings(markdown: string): PaperHeading[] {
  const used = new Set<string>()
  const headings: PaperHeading[] = []
  let fence = ""
  for (const [index, line] of markdown.split(/\r?\n/).entries()) {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (marker) {
      if (!fence) fence = marker[1]
      else if (marker[1].startsWith(fence) && !marker[2].trim()) fence = ""
      continue
    }
    if (fence) continue
    const heading = /^ {0,3}(#{1,6})[\t ]+(.+)$/.exec(line)
    if (!heading) continue
    const title = heading[2].trim().replace(/[\t ]+#+$/, "")
    if (!title) continue
    const base = slugifyAnchor(title) || "section"
    let id = base
    let suffix = 2
    while (used.has(id)) id = `${base}-${suffix++}`
    used.add(id)
    headings.push({ title, id, line: index + 1, level: heading[1].length })
  }
  return headings
}
