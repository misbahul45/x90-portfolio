import { PIPELINES } from "#/lib/domain/pipelines"
import { getPaperHeadings, paperBody, readPaper } from "#/lib/domain/article-paper"
import { LAB_PROFILES } from "#/lib/domain/profiles"
import {
  CONTACT_INFO,
  LAB_POSITIONING,
  LAB_VISION,
  PROCESS_STEPS,
  SERVICE_OFFERINGS,
  TECH_STACK,
} from "#/lib/domain/services"
import { slugifyAnchor } from "#/lib/slug"
import type { ZenoSourceKind } from "#/lib/zeno/types"

export type ZenoPassage = {
  id: string
  docId: string
  kind: ZenoSourceKind
  title: string
  section: string | null
  text: string
  keywords: string
  url: string
}

export type ProjectRecord = {
  slug: string
  title: string
  description: string
  content: string
  technologies: string[]
  category: string | null
  relatedResearch: string[]
}

export type ResearchRecord = {
  slug: string
  title: string
  excerpt: string
  content: string
  category: string | null
  tags: string[]
  relatedProjects: string[]
}

export type TeamRecord = {
  name: string
  role: string
  bio: string | null
}

export type ContentSection = {
  heading: string | null
  anchor: string | null
  text: string
}

type RichNode = {
  type?: string
  text?: string
  attrs?: { level?: number }
  content?: RichNode[]
}

const PASSAGE_MAX = 900
const MAX_PASSAGES_PER_DOC = 12
const MAX_PAPER_PASSAGES = 96

function nodeText(node: RichNode): string {
  if (node.type === "text") return node.text ?? ""
  if (node.type === "hardBreak") return " "
  const children = node.content ?? []
  const inline = children.every((child) => child.type === "text" || child.type === "hardBreak")
  return children.map(nodeText).join(inline ? "" : " ")
}

function parseRichDoc(content: string): RichNode | null {
  if (!content.trim().startsWith("{")) return null
  try {
    const parsed = JSON.parse(content) as RichNode
    return Array.isArray(parsed.content) ? parsed : null
  } catch {
    return null
  }
}

function collapse(value: string): string {
  return value.replace(/\s+/g, " ").trim()
}

export function splitSections(content: string): ContentSection[] {
  const sections: ContentSection[] = []
  let current: ContentSection = { heading: null, anchor: null, text: "" }

  const push = (): void => {
    const text = collapse(current.text)
    if (text) sections.push({ ...current, text })
  }

  const open = (heading: string, level: number): void => {
    push()
    current = {
      heading,
      anchor: level >= 2 ? slugifyAnchor(heading) || null : null,
      text: "",
    }
  }

  const paper = readPaper(content)
  const doc = parseRichDoc(content)
  if (paper !== null) {
    const body = paperBody(paper)
    const headings = new Map(getPaperHeadings(body).map((heading) => [heading.line, heading]))
    for (const [index, line] of body.split(/\r?\n/).entries()) {
      const heading = headings.get(index + 1)
      if (heading) {
        push()
        current = { heading: heading.title, anchor: heading.id, text: "" }
      } else {
        current.text += ` ${line}`
      }
    }
  } else if (doc) {
    for (const node of doc.content ?? []) {
      if (node.type === "heading") {
        open(collapse(nodeText(node)), node.attrs?.level ?? 2)
      } else {
        current.text += ` ${nodeText(node)}`
      }
    }
  } else {
    for (const line of content.split("\n")) {
      const heading = /^(#{1,6})\s+(.+)$/.exec(line.trim())
      if (heading) {
        open(collapse(heading[2]), 1)
      } else {
        current.text += ` ${line}`
      }
    }
  }
  push()
  return sections
}

export function chunkText(text: string, max = PASSAGE_MAX): string[] {
  const clean = collapse(text)
  if (!clean) return []
  const chunks: string[] = []
  let rest = clean
  while (rest.length > max) {
    const window = rest.slice(0, max)
    const sentence = window.lastIndexOf(". ")
    const space = window.lastIndexOf(" ")
    const cut = sentence > max / 2 ? sentence + 1 : space > 0 ? space : max
    chunks.push(rest.slice(0, cut).trim())
    rest = rest.slice(cut).trim()
  }
  if (rest) chunks.push(rest)
  return chunks
}

type PassageSeed = Omit<ZenoPassage, "id">

function numbered(seeds: PassageSeed[], limit = MAX_PASSAGES_PER_DOC): ZenoPassage[] {
  return seeds.slice(0, limit).map((seed, index) => ({ ...seed, id: `${seed.docId}#${index}` }))
}

function documentPassages(input: {
  docId: string
  kind: ZenoSourceKind
  title: string
  url: string
  summary: string
  content: string
  keywords: string
}): ZenoPassage[] {
  const base = {
    docId: input.docId,
    kind: input.kind,
    title: input.title,
    keywords: input.keywords,
  }
  const seeds: PassageSeed[] = [{ ...base, section: null, text: collapse(input.summary), url: input.url }]
  for (const section of splitSections(input.content)) {
    for (const chunk of chunkText(section.text)) {
      seeds.push({
        ...base,
        section: section.heading,
        text: chunk,
        url: section.anchor ? `${input.url}#${section.anchor}` : input.url,
      })
    }
  }
  return numbered(seeds, readPaper(input.content) === null ? MAX_PASSAGES_PER_DOC : MAX_PAPER_PASSAGES)
}

export function projectPassages(project: ProjectRecord): ZenoPassage[] {
  const facts = [
    project.description,
    project.technologies.length > 0 ? `Stack: ${project.technologies.join(", ")}.` : "",
    project.category ? `Domain: ${project.category}.` : "",
    project.relatedResearch.length > 0 ? `Related research: ${project.relatedResearch.join(", ")}.` : "",
  ]
  return documentPassages({
    docId: `project:${project.slug}`,
    kind: "project",
    title: project.title,
    url: `/projects/${project.slug}`,
    summary: facts.filter(Boolean).join(" "),
    content: project.content,
    keywords: [project.category ?? "", ...project.technologies].join(" "),
  })
}

export function researchPassages(article: ResearchRecord): ZenoPassage[] {
  const facts = [
    article.excerpt,
    article.tags.length > 0 ? `Topics: ${article.tags.join(", ")}.` : "",
    article.category ? `Domain: ${article.category}.` : "",
    article.relatedProjects.length > 0 ? `Applied in: ${article.relatedProjects.join(", ")}.` : "",
  ]
  return documentPassages({
    docId: `research:${article.slug}`,
    kind: "research",
    title: article.title,
    url: `/research/${article.slug}`,
    summary: facts.filter(Boolean).join(" "),
    content: article.content,
    keywords: [article.category ?? "", ...article.tags].join(" "),
  })
}

export function teamPassages(members: TeamRecord[]): ZenoPassage[] {
  if (members.length === 0) return []
  return numbered(
    members.map((member) => ({
      docId: "team",
      kind: "team",
      title: "The team",
      section: member.name,
      text: collapse(`${member.name}, ${member.role}. ${member.bio ?? ""}`),
      keywords: "team people who",
      url: "/about",
    })),
  )
}

function sitePassage(input: {
  docId: string
  kind: ZenoSourceKind
  title: string
  section?: string
  text: string
  keywords: string
  url: string
}): ZenoPassage {
  return { ...input, id: `${input.docId}#0`, section: input.section ?? null }
}

export function sitePassages(): ZenoPassage[] {
  const services = SERVICE_OFFERINGS.map((service) =>
    sitePassage({
      docId: `service:${service.key}`,
      kind: "service",
      title: service.title,
      text: `${service.tagline}. ${service.description} Deliverables: ${service.deliverables.join(", ")}. Stack: ${service.stack.join(", ")}.`,
      keywords: `service build offer ${service.key}`,
      url: "/#services",
    }),
  )
  const pipelines = PIPELINES.map((pipeline) =>
    sitePassage({
      docId: `pipeline:${pipeline.key}`,
      kind: "lab",
      title: pipeline.label,
      text: `${pipeline.summary} Stages in order: ${pipeline.stages
        .map((stage, index) => `${index + 1}. ${stage.title} (${stage.detail})`)
        .join(" ")}`,
      keywords: `pipeline flow process stages ${pipeline.key}`,
      url: "/#lab",
    }),
  )
  return [
    sitePassage({
      docId: "lab:overview",
      kind: "lab",
      title: LAB_POSITIONING.label,
      text: `${LAB_POSITIONING.statement} ${LAB_POSITIONING.supporting} ${LAB_VISION.description} Trajectory: ${LAB_VISION.trajectory.join(", ")}.`,
      keywords: "lab studio software house about vision",
      url: "/#lab",
    }),
    ...services,
    sitePassage({
      docId: "process",
      kind: "lab",
      title: "From brief to shipped product",
      text: PROCESS_STEPS.map((step) => `${step.index}. ${step.title} (${step.duration}): ${step.description}`).join(" "),
      keywords: "process engagement timeline duration steps flow how work",
      url: "/#process",
    }),
    ...pipelines,
    sitePassage({
      docId: "stack",
      kind: "lab",
      title: "Tech stack",
      text: TECH_STACK.map((group) => `${group.group}: ${group.items.join(", ")}.`).join(" "),
      keywords: "stack technology tools framework database",
      url: "/#stack",
    }),
    sitePassage({
      docId: "contact",
      kind: "lab",
      title: "Contact and project brief",
      text: `Send a brief through the form on the home page. Email ${CONTACT_INFO.email}. WhatsApp ${CONTACT_INFO.whatsappDisplay}. Typical response time: ${CONTACT_INFO.responseTime}.`,
      keywords: "contact brief hire email whatsapp price quote budget start collaborate",
      url: "/#contact",
    }),
    ...LAB_PROFILES.map((profile) =>
      sitePassage({
        docId: `profile:${profile.key}`,
        kind: "lab",
        title: `${profile.name} profile`,
        text: `X90 Labs public ${profile.name} profile at ${profile.handle}.`,
        keywords: "public profile models datasets notebooks open source",
        url: profile.url,
      }),
    ),
  ]
}
