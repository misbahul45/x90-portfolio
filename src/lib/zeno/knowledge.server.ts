import { ensurePrisma } from "#/db"
import { ARTICLE_STATUS } from "#/lib/domain/article-status"
import { PROJECT_STATUS } from "#/lib/domain/project-status"
import { projectPassages, researchPassages, sitePassages, teamPassages } from "#/lib/zeno/corpus"
import type { ZenoPassage } from "#/lib/zeno/corpus"
import type { ZenoPage } from "#/lib/zeno/conversation"
import type { Prisma } from "#/generated/prisma/client"

export type ZenoKnowledge = {
  passages: ZenoPassage[]
}

const CACHE_MS = 60_000
const DEGRADED_CACHE_MS = 5_000
const MAX_RECORDS = 60

let cache: { expiresAt: number; value: Promise<ZenoKnowledge> } | null = null

const projectInclude = {
  category: { select: { name: true } },
  research: {
    where: { article: { status: ARTICLE_STATUS.PUBLISHED } },
    select: { article: { select: { title: true, slug: true, excerpt: true } } },
  },
} as const

const researchInclude = {
  category: { select: { name: true } },
  tags: { select: { tag: { select: { name: true } } } },
  projects: {
    where: { project: { status: PROJECT_STATUS.PUBLISHED } },
    select: { project: { select: { title: true, slug: true, description: true, technologies: true } } },
  },
} as const

type ProjectRow = Prisma.ProjectGetPayload<{ include: typeof projectInclude }>
type ResearchRow = Prisma.ArticleGetPayload<{ include: typeof researchInclude }>

function projectDocument(row: ProjectRow): ZenoPassage[] {
  return projectPassages({
    ...row,
    category: row.category?.name ?? null,
    relatedResearch: row.research.map(({ article }) => article.title),
  })
}

function researchDocument(row: ResearchRow): ZenoPassage[] {
  return researchPassages({
    ...row,
    category: row.category?.name ?? null,
    tags: row.tags.map(({ tag }) => tag.name),
    relatedProjects: row.projects.map(({ project }) => project.title),
  })
}

async function loadProjects() {
  const prisma = await ensurePrisma()
  const rows = await prisma.project.findMany({
    where: { status: PROJECT_STATUS.PUBLISHED },
    orderBy: [{ featured: "desc" }, { order: "asc" }],
    take: MAX_RECORDS,
    include: projectInclude,
  })
  return rows.map(projectDocument)
}

async function loadResearch() {
  const prisma = await ensurePrisma()
  const rows = await prisma.article.findMany({
    where: { status: ARTICLE_STATUS.PUBLISHED },
    orderBy: { publishedAt: "desc" },
    take: MAX_RECORDS,
    include: researchInclude,
  })
  return rows.map(researchDocument)
}

export async function loadReadingContext(page: ZenoPage): Promise<{
  current: ZenoPassage[]
  related: ZenoPassage[]
}> {
  if (!page.slug || (page.kind !== "project" && page.kind !== "research")) return { current: [], related: [] }
  const prisma = await ensurePrisma()
  if (page.kind === "project") {
    const row = await prisma.project.findFirst({
      where: { slug: page.slug, status: PROJECT_STATUS.PUBLISHED },
      include: projectInclude,
    })
    if (!row) return { current: [], related: [] }
    return {
      current: projectDocument(row),
      related: row.research.flatMap(({ article }) => researchPassages({
        ...article, category: null, content: "", tags: [], relatedProjects: [row.title],
      })),
    }
  }
  const row = await prisma.article.findFirst({
    where: { slug: page.slug, status: ARTICLE_STATUS.PUBLISHED },
    include: researchInclude,
  })
  if (!row) return { current: [], related: [] }
  return {
    current: researchDocument(row),
    related: row.projects.flatMap(({ project }) => projectPassages({
      ...project, category: null, content: "", relatedResearch: [row.title],
    })),
  }
}

async function loadTeam() {
  const prisma = await ensurePrisma()
  const rows = await prisma.teamMember.findMany({
    orderBy: { order: "asc" },
    take: MAX_RECORDS,
    select: { name: true, role: true, bio: true },
  })
  return teamPassages(rows)
}

function reportFailure(label: string, reason: unknown): void {
  console.error(`[zeno] could not load ${label}`, reason)
}

async function build(): Promise<ZenoKnowledge> {
  const [projects, research, team] = await Promise.allSettled([loadProjects(), loadResearch(), loadTeam()])
  if (projects.status === "rejected") reportFailure("projects", projects.reason)
  if (research.status === "rejected") reportFailure("research", research.reason)
  if (team.status === "rejected") reportFailure("team", team.reason)
  if ([projects, research, team].some((result) => result.status === "rejected") && cache) {
    cache.expiresAt = Date.now() + DEGRADED_CACHE_MS
  }
  const projectDocs = projects.status === "fulfilled" ? projects.value : []
  const researchDocs = research.status === "fulfilled" ? research.value : []
  return {
    passages: [
      ...projectDocs.flat(),
      ...researchDocs.flat(),
      ...(team.status === "fulfilled" ? team.value : []),
      ...sitePassages(),
    ],
  }
}

export function loadKnowledge(): Promise<ZenoKnowledge> {
  if (!cache || cache.expiresAt <= Date.now()) {
    cache = { expiresAt: Date.now() + CACHE_MS, value: build() }
  }
  return cache.value
}
