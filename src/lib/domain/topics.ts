import { isValidSlug, slugify } from "#/lib/slug"

export type TopicCount = { slug: string; name: string; count: number }
export type PublicTopics = {
  categories: Array<Omit<TopicCount, "count"> & { research: number; projects: number }>
  tags: TopicCount[]
}

export type HashtagTarget = {
  kind: "category" | "project" | "research" | "tag"
  slug: string
  title: string
}

export const MAX_HASHTAGS = 40

export function parseTopic(value: unknown): string | undefined {
  return typeof value === "string" && value.length <= 120 && isValidSlug(value) ? value : undefined
}

export function matchHashtags(text: string) {
  return Array.from(text.matchAll(/(?<![\p{L}\p{N}_/#])#([\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*)(?![\p{L}\p{N}_])/gu))
    .map((match) => ({ label: match[0], slug: slugify(match[1].replaceAll("_", "-")), index: match.index }))
    .filter(({ slug }) => Boolean(parseTopic(slug)))
}

const targetOrder: HashtagTarget["kind"][] = ["category", "project", "research", "tag"]

export function resolveHashtags(slugs: string[], targets: HashtagTarget[]) {
  return Object.fromEntries(slugs.flatMap((slug) => {
    for (const kind of targetOrder) {
      const exact = targets.find((target) => target.kind === kind && target.slug === slug)
      if (exact) return [[slug, exact] as const]
    }
    const compact = slug.replaceAll("-", "")
    const matches = targets.filter((target) => target.slug.replaceAll("-", "") === compact)
    return matches.length === 1 ? [[slug, matches[0]] as const] : []
  }))
}
