import { ensurePrisma } from "#/db"
import { ARTICLE_STATUS } from "#/lib/domain/article-status"
import { PROJECT_STATUS } from "#/lib/domain/project-status"
import { projectPassages, researchPassages, sitePassages, teamPassages } from "#/lib/zeno/corpus"
import type { ZenoPassage } from "#/lib/zeno/corpus"

export type ZenoKnowledge = {
  passages: ZenoPassage[]
  published: { projects: number; research: number }
}

const CACHE_MS = 60_000
const DEGRADED_CACHE_MS = 5_000
const MAX_RECORDS = 60

let cache: { expiresAt: number; value: Promise<ZenoKnowledge> } | null = null

async function loadProjects() {
  const prisma = await ensurePrisma()
  const rows = await prisma.project.findMany({
    where: { status: PROJECT_STATUS.PUBLISHED },
    orderBy: [{ featured: "desc" }, { order: "asc" }],
    take: MAX_RECORDS,
    include: {
      category: { select: { name: true } },
      research: {
        where: { article: { status: ARTICLE_STATUS.PUBLISHED } },
        select: { article: { select: { title: true } } },
      },
    },
  })
  return rows.map((row) =>
    projectPassages({
      slug: row.slug,
      title: row.title,
      description: row.description,
      content: row.content,
      technologies: row.technologies,
      category: row.category?.name ?? null,
      relatedResearch: row.research.map((entry) => entry.article.title),
    }),
  )
}

async function loadResearch() {
  const prisma = await ensurePrisma()
  const rows = await prisma.article.findMany({
    where: { status: ARTICLE_STATUS.PUBLISHED },
    orderBy: { publishedAt: "desc" },
    take: MAX_RECORDS,
    include: {
      category: { select: { name: true } },
      tags: { select: { tag: { select: { name: true } } } },
      projects: {
        where: { project: { status: PROJECT_STATUS.PUBLISHED } },
        select: { project: { select: { title: true } } },
      },
    },
  })
  return rows.map((row) =>
    researchPassages({
      slug: row.slug,
      title: row.title,
      excerpt: row.excerpt,
      content: row.content,
      category: row.category?.name ?? null,
      tags: row.tags.map((entry) => entry.tag.name),
      relatedProjects: row.projects.map((entry) => entry.project.title),
    }),
  )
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
    published: { projects: projectDocs.length, research: researchDocs.length },
  }
}

export function loadKnowledge(): Promise<ZenoKnowledge> {
  if (!cache || cache.expiresAt <= Date.now()) {
    cache = { expiresAt: Date.now() + CACHE_MS, value: build() }
  }
  return cache.value
}
