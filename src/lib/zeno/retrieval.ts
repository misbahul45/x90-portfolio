import type { ZenoPassage } from "#/lib/zeno/corpus"
import { wantsProjectHelp } from "#/lib/zeno/conversation"
import { ZENO_MAX_SOURCES } from "#/lib/zeno/types"
import type { ZenoSource, ZenoSourceKind } from "#/lib/zeno/types"

const STOPWORDS = new Set(
  (
    "a an and are as at be been but by can could do does for from had has have how i if in into is it its me my of on or our " +
    "should so that the their them then there these they this those to us was we were what when where which who why will with " +
    "would you your about any some here tell give show please x90 labs lab zeno " +
    "ada adalah agar akan aku anda apa apakah atau bagaimana bagi bisa buat dalam dan dapat dari dengan di dong dia ini itu " +
    "jadi juga kah kalau kalian kami kamu ke kita lalu lah mana mau nya oleh pada saja saya sebagai sudah tentang tolong " +
    "untuk yang ya gimana jelaskan kasih dimana siapa saja"
  ).split(" "),
)

const GLOSSARY: Record<string, string[]> = {
  layanan: ["service"],
  jasa: ["service"],
  proyek: ["project"],
  projek: ["project"],
  riset: ["research"],
  penelitian: ["research"],
  kontak: ["contact"],
  hubungi: ["contact"],
  harga: ["price", "quote", "brief"],
  biaya: ["price", "quote", "brief"],
  otomasi: ["automation"],
  otomatisasi: ["automation"],
  aplikasi: ["app", "product"],
  situs: ["web"],
  asisten: ["assistant"],
  agen: ["agent"],
  tim: ["team"],
  alur: ["flow", "process"],
  proses: ["process"],
  tahapan: ["stages", "process"],
  arsitektur: ["architecture"],
  teknologi: ["stack"],
  waktu: ["timeline", "duration"],
  lama: ["timeline", "duration"],
  data: ["dataset"],
  pelatihan: ["train"],
  ringkas: ["summary", "result", "finding"],
  metode: ["method", "experiment"],
  hasil: ["result", "finding"],
  keterbatasan: ["limitation", "constraint", "validity"],
  serupa: ["similar", "service"],
}

const KIND_HINTS: Array<{ kind: ZenoSourceKind; pattern: RegExp }> = [
  { kind: "project", pattern: /\b(projects?|proyek|projek|portfolio|portofolio|case stud(y|ies)|karya)\b/i },
  { kind: "research", pattern: /\b(research|papers?|articles?|riset|penelitian|investigations?|findings?|publikasi|artikel)\b/i },
  { kind: "service", pattern: /\b(services?|offers?|build|layanan|jasa|capabilit(y|ies)|bikin)\b/i },
  { kind: "team", pattern: /\b(team|tim|who (is|are)|siapa|founder|people)\b/i },
]

const K1 = 1.2
const B = 0.75
const TITLE_WEIGHT = 3
const HINT_BOOST = 2
const PAGE_BOOST = 4
const MAX_PER_DOC = 2
const FALLBACK_DOCS = ["lab:overview", "contact"]

function stem(token: string): string {
  if (token.length > 4 && token.endsWith("ies")) return `${token.slice(0, -3)}y`
  if (token.length > 5 && token.endsWith("ing")) return token.slice(0, -3)
  if (token.length > 3 && token.endsWith("s") && !token.endsWith("ss")) return token.slice(0, -1)
  return token
}

export function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token))
    .map(stem)
}

export function expandQuery(query: string): string[] {
  const tokens = tokenize(query)
  const expanded = tokens.flatMap((token) => (GLOSSARY[token] ?? []).map(stem))
  return [...new Set([...tokens, ...expanded])]
}

type Indexed = {
  passage: ZenoPassage
  counts: Map<string, number>
  length: number
}

function indexPassage(passage: ZenoPassage): Indexed {
  const counts = new Map<string, number>()
  const add = (tokens: string[], weight: number): void => {
    for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + weight)
  }
  const body = tokenize(passage.text)
  add(body, 1)
  add(tokenize(`${passage.title} ${passage.section ?? ""}`), TITLE_WEIGHT)
  add(tokenize(passage.keywords), 1)
  return { passage, counts, length: body.length + 1 }
}

export type RankedPassage = {
  passage: ZenoPassage
  score: number
}

export function rankPassages(input: {
  query: string
  passages: ZenoPassage[]
  currentDocId?: string | null
  relatedDocIds?: string[]
  limit?: number
}): RankedPassage[] {
  const limit = input.limit ?? ZENO_MAX_SOURCES
  if (limit < 1) return []
  const indexed = input.passages.map(indexPassage)
  if (indexed.length === 0) return []
  const average = indexed.reduce((sum, entry) => sum + entry.length, 0) / indexed.length
  const terms = expandQuery(input.query)
  const frequency = new Map(
    terms.map((term) => [term, indexed.filter((entry) => entry.counts.has(term)).length]),
  )
  const hinted = new Set(KIND_HINTS.filter((hint) => hint.pattern.test(input.query)).map((hint) => hint.kind))
  const relatedQuestion = /\b(?:related|relates?|apply|applied|behind|terkait|berkaitan|menerapkan)\b/i.test(input.query)
  const related = new Set(relatedQuestion ? input.relatedDocIds : [])
  const projectHelp = wantsProjectHelp(input.query)

  const scored = indexed.map((entry) => {
    let score = 0
    for (const term of terms) {
      const tf = entry.counts.get(term)
      if (!tf) continue
      const df = frequency.get(term) ?? 0
      const idf = Math.log(1 + (indexed.length - df + 0.5) / (df + 0.5))
      score += (idf * tf * (K1 + 1)) / (tf + K1 * (1 - B + (B * entry.length) / average))
    }
    const opening = entry.passage.id.endsWith("#0")
    if (hinted.has(entry.passage.kind) && opening) score += HINT_BOOST
    if (entry.passage.docId === input.currentDocId) score += opening ? PAGE_BOOST : PAGE_BOOST / 2
    if (opening && related.has(entry.passage.docId)) score += PAGE_BOOST
    if (projectHelp && entry.passage.kind === "service") score += HINT_BOOST
    return { passage: entry.passage, score }
  })

  const perDoc = new Map<string, number>()
  const ranked: RankedPassage[] = []
  if (projectHelp) {
    const contact = scored.find(({ passage }) => passage.docId === "contact")
    if (contact) {
      ranked.push(contact)
      perDoc.set(contact.passage.docId, 1)
    }
  }
  for (const candidate of scored.filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score)) {
    if (ranked.length >= limit) break
    const used = perDoc.get(candidate.passage.docId) ?? 0
    if (candidate.passage.docId === "contact" && used > 0) continue
    const docLimit = candidate.passage.docId === input.currentDocId ? MAX_PER_DOC + 1 : MAX_PER_DOC
    if (used >= docLimit) continue
    perDoc.set(candidate.passage.docId, used + 1)
    ranked.push(candidate)
  }

  if (ranked.length > 0) return ranked
  return input.passages
    .filter((passage) => FALLBACK_DOCS.includes(passage.docId) || passage.kind === "service")
    .slice(0, limit)
    .map((passage) => ({ passage, score: 0 }))
}

const EXCERPT_MAX = 220

export function toSources(ranked: RankedPassage[]): ZenoSource[] {
  return ranked.map(({ passage }, index) => ({
    n: index + 1,
    id: passage.id,
    kind: passage.kind,
    title: passage.title,
    section: passage.section,
    excerpt:
      passage.text.length > EXCERPT_MAX ? `${passage.text.slice(0, EXCERPT_MAX).trimEnd()}…` : passage.text,
    url: passage.url,
  }))
}
