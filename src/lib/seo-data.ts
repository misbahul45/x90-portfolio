import { createIsomorphicFn } from "@tanstack/react-start"
import { ApiRequestError, apiGet } from "#/lib/api-client"
import type { ArticleListItem } from "#/hooks/useArticles"
import type { ProjectListItem } from "#/hooks/useProjects"

export type PublicRecord<T> = { status: "found"; record: T } | { status: "missing" } | { status: "unavailable" }

async function fetchRecord<T>(path: string): Promise<PublicRecord<T>> {
  try {
    return { status: "found", record: await apiGet<T>(path) }
  } catch (error) {
    return error instanceof ApiRequestError && error.status === 404 ? { status: "missing" } : { status: "unavailable" }
  }
}

export const loadProject = createIsomorphicFn()
  .server(async (slug: string): Promise<PublicRecord<ProjectListItem>> => {
    try {
      const { ensurePrisma } = await import("#/db")
      const { projectService } = await import("#/lib/services/project-service")
      await ensurePrisma()
      const row = await projectService.bySlug(slug)
      if (!row) return { status: "missing" }
      const research = row.research.filter((entry) => entry.article.status === "PUBLISHED")
      return { status: "found", record: { ...row, research } }
    } catch (error) {
      console.error("[seo] project lookup failed", error)
      return { status: "unavailable" }
    }
  })
  .client((slug: string): Promise<PublicRecord<ProjectListItem>> => fetchRecord(`/api/handlers/projects/${slug}`))

export const loadArticle = createIsomorphicFn()
  .server(async (slug: string): Promise<PublicRecord<ArticleListItem>> => {
    try {
      const { ensurePrisma } = await import("#/db")
      const { articleService } = await import("#/lib/services/article-service")
      await ensurePrisma()
      const row = await articleService.bySlugPublic(slug)
      if (!row) return { status: "missing" }
      const projects = row.projects.filter((entry) => entry.project.status === "PUBLISHED")
      const author = { id: row.author.id, name: row.author.name, email: "", image: row.author.image }
      return { status: "found", record: { ...row, projects, author } }
    } catch (error) {
      console.error("[seo] research lookup failed", error)
      return { status: "unavailable" }
    }
  })
  .client((slug: string): Promise<PublicRecord<ArticleListItem>> => fetchRecord(`/api/handlers/articles/${slug}`))
