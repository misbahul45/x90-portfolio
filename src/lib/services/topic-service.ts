import { ensurePrisma } from "#/db"
import { Prisma } from "#/generated/prisma/client"
import { ARTICLE_STATUS } from "#/lib/domain/article-status"
import { PROJECT_STATUS } from "#/lib/domain/project-status"
import { resolveHashtags } from "#/lib/domain/topics"
import type { HashtagTarget, PublicTopics } from "#/lib/domain/topics"

export async function listPublicTopics(): Promise<PublicTopics> {
  const prisma = await ensurePrisma()
  const [categories, tags] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: {
        name: true,
        slug: true,
        _count: {
          select: {
            articles: { where: { status: ARTICLE_STATUS.PUBLISHED } },
            projects: { where: { status: PROJECT_STATUS.PUBLISHED } },
          },
        },
      },
    }),
    prisma.tag.findMany({
      where: { articles: { some: { article: { status: ARTICLE_STATUS.PUBLISHED } } } },
      orderBy: { name: "asc" },
      select: {
        name: true,
        slug: true,
        _count: { select: { articles: { where: { article: { status: ARTICLE_STATUS.PUBLISHED } } } } },
      },
    }),
  ])

  return {
    categories: categories.map(({ name, slug, _count }) => ({
      name, slug, research: _count.articles, projects: _count.projects,
    })),
    tags: tags.map(({ name, slug, _count }) => ({ name, slug, count: _count.articles })),
  }
}

export async function findHashtagTargets(slugs: string[]): Promise<Record<string, HashtagTarget>> {
  if (slugs.length === 0) return {}
  const prisma = await ensurePrisma()
  const compact = [...new Set(slugs.map((slug) => slug.replaceAll("-", "")))]
  const matches = await prisma.$queryRaw<HashtagTarget[]>(Prisma.sql`
    SELECT kind, slug, title
    FROM (
      SELECT 'category' AS kind, slug, name AS title FROM category
      UNION ALL
      SELECT 'project', slug, title FROM project WHERE status = 'PUBLISHED'
      UNION ALL
      SELECT 'research', slug, title FROM article WHERE status = 'PUBLISHED'
      UNION ALL
      SELECT 'tag', tag.slug, tag.name
      FROM tag
      WHERE EXISTS (
        SELECT 1 FROM tag_on_article
        JOIN article ON article.id = tag_on_article."articleId"
        WHERE tag_on_article."tagId" = tag.id AND article.status = 'PUBLISHED'
      )
    ) AS targets
    WHERE replace(slug, '-', '') IN (${Prisma.join(compact)})
  `)
  return resolveHashtags(slugs, matches)
}
