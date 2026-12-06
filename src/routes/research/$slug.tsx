import { createFileRoute, Link, notFound } from "@tanstack/react-router"
import { ArrowLeft, ArrowUpRight } from "lucide-react"
import { NodeArt } from "#/components/deepmind/NodeArt"
import { Reveal } from "#/components/deepmind/Reveal"
import { SectionHeader } from "#/components/deepmind/SectionHeader"
import { outlinePillClass, primaryPillClass } from "#/components/deepmind/styles"
import { ResearchNewsItem } from "#/components/research/ResearchNewsItem"
import { Button } from "#/components/ui/button"
import { Skeleton } from "#/components/ui/skeleton"
import { useArticle, useInfiniteArticles, type ArticleListItem } from "#/hooks/useArticles"
import { formatFullDate } from "#/lib/format-date"
import { HashtagLink, HashtagText } from "#/components/HashtagLink"
import { PaperContent } from "#/components/PaperContent"
import { ZenoPageAssist } from "#/components/ZenoPageAssist"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "#/components/ui/accordion"
import { useHashtagTargets } from "#/hooks/usePublicTopics"
import { getPaperHeadings, paperBody, readPaper } from "#/lib/domain/article-paper"
import { getContentHashtags, TiptapContent } from "#/lib/tiptap-renderer"
import type { HashtagLinks } from "#/components/HashtagLink"
import { NOINDEX_META, SITE_NAME, absoluteUrl, breadcrumbs, buildSeo, cleanTitle, clipDescription, pageTitle } from "#/lib/seo"
import { loadArticle } from "#/lib/seo-data"

export const Route = createFileRoute("/research/$slug")({
  loader: async ({ params }) => {
    const result = await loadArticle(params.slug)
    if (result.status === "missing") throw notFound()
    return result.status === "found" ? result.record : null
  },
  head: ({ loaderData, params }) => {
    if (loaderData === undefined) return { meta: [{ title: pageTitle("Research not found") }, NOINDEX_META] }
    const path = `/research/${params.slug}`
    const title = loaderData?.title ?? "Research"
    const description = loaderData?.excerpt ?? ""
    return buildSeo({
      title: pageTitle(title),
      description,
      path,
      type: "article",
      image: loaderData?.coverImage,
      structured: loaderData
        ? [
            {
              "@type": "TechArticle",
              headline: cleanTitle(title),
              description: clipDescription(description),
              mainEntityOfPage: absoluteUrl(path),
              datePublished: loaderData.publishedAt ? new Date(loaderData.publishedAt).toISOString() : undefined,
              author: { "@type": "Person", name: loaderData.author?.name ?? SITE_NAME },
              publisher: { "@type": "Organization", name: SITE_NAME, logo: absoluteUrl("/logo512.png") },
            },
            breadcrumbs([
              { name: "Home", path: "/" },
              { name: "Research", path: "/research" },
              { name: cleanTitle(title), path },
            ]),
          ]
        : [],
    })
  },
  notFoundComponent: () => <ArticleNotFound />,
  component: ArticleDetailPage,
})

function ArticleDetailPage() {
  const { slug } = Route.useParams()
  const { data: article, isPending, isError } = useArticle(slug, Route.useLoaderData() ?? undefined)

  if (isPending) return <ArticleSkeleton />
  if (isError || !article) return <ArticleNotFound />

  return <ArticleDetailView article={article} />
}

function BackLink() {
  return (
    <Link
      to="/research"
      className="inline-flex items-center gap-2 text-[15px] text-[var(--lab-ink-soft)] no-underline hover:text-[var(--lab-orange)]"
    >
      <ArrowLeft className="size-4" aria-hidden />
      All research
    </Link>
  )
}

function ArticleNotFound() {
  return (
    <main className="pt-36 sm:pt-44">
      <div className="dm-shell">
        <div className="mx-auto max-w-2xl">
          <BackLink />
          <h1 className="dm-title mt-8">This research is not available</h1>
          <p className="dm-subtitle mt-1">
            It may still be a draft, archived or moved. Browse the rest of the lab notebook.
          </p>
          <Button asChild className={`${primaryPillClass} mt-10`}>
            <Link to="/research">Back to research</Link>
          </Button>
        </div>
      </div>
    </main>
  )
}

function ArticleSkeleton() {
  return (
    <main className="pt-36 sm:pt-44" aria-busy="true">
      <div className="dm-shell">
        <div className="mx-auto max-w-3xl">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="mt-8 h-14 w-full" />
          <Skeleton className="mt-3 h-14 w-2/3" />
          <Skeleton className="mt-10 aspect-[16/9] w-full rounded-3xl" />
        </div>
      </div>
    </main>
  )
}

function ArticleDetailView({ article }: { article: ArticleListItem }) {
  const references = useHashtagTargets(getContentHashtags(article.content, article.excerpt))
  const hashtagLinks: HashtagLinks = { section: "research", targets: references.data ?? {} }
  const paper = readPaper(article.content)
  const headings = paper === null ? [] : getPaperHeadings(paperBody(paper)).filter(({ level }) => level <= 2)
  const related = useInfiniteArticles({ categorySlug: article.category?.slug, pageSize: 4 })
  const moreArticles = (related.data?.pages[0]?.items ?? [])
    .filter((item) => item.id !== article.id)
    .slice(0, 3)
  const projects = (article.projects ?? []).filter((entry) => entry.project.status === "PUBLISHED")
  const meta = [
    formatFullDate(article.publishedAt),
    article.readingTime ? `${article.readingTime} min read` : "",
    article.author?.name ? `By ${article.author.name}` : "",
  ].filter(Boolean)

  return (
    <main>
      <article className={paper === null ? "pt-36 sm:pt-44" : "pt-28 sm:pt-36"}>
        <div className="dm-shell">
          <div className={paper === null ? "mx-auto max-w-4xl" : "mx-auto max-w-5xl"}>
            <BackLink />
            <h1 className={paper === null ? "dm-display mt-10" : "dm-display dm-paper-heading mt-7 max-w-4xl"}>{article.title}</h1>
            {article.excerpt ? <p className="dm-lede mt-8 max-w-3xl"><HashtagText text={article.excerpt} links={hashtagLinks} /></p> : null}
            {meta.length > 0 ? (
              <p className="mt-8 text-[15px] text-[var(--lab-ink-soft)]">{meta.join("  ·  ")}</p>
            ) : null}
            <ZenoPageAssist kind="research" />
          </div>

          {article.coverImage || paper === null ? <Reveal className="mx-auto mt-14 max-w-5xl">
            <div className="dm-media aspect-[16/9]">
              {article.coverImage ? (
                <img src={article.coverImage} alt={`${article.title} cover`} className="h-full w-full object-cover" />
              ) : (
                <NodeArt seed={article.slug} />
              )}
            </div>
          </Reveal> : null}

          <div className="mx-auto mt-14 grid max-w-5xl gap-8 lg:grid-cols-[minmax(0,1fr)_14rem] lg:gap-14">
            <div className="min-w-0 max-w-3xl text-[17px] leading-8 lg:col-start-1 lg:row-start-1">
              {paper === null
                ? <TiptapContent content={article.content} fallbackClassName="text-[var(--lab-ink)]" hashtagLinks={hashtagLinks} />
                : <PaperContent markdown={paper} hashtagLinks={hashtagLinks} />}
            </div>
            <aside className={`space-y-8 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:self-start ${headings.length > 0 ? "row-start-1" : ""}`}>
              {headings.length > 0 ? (
                <Accordion type="single" collapsible defaultValue="contents" className="border-y border-[var(--lab-line)]">
                  <AccordionItem value="contents" className="border-0">
                    <AccordionTrigger className="text-[var(--lab-ink)]">Contents</AccordionTrigger>
                    <AccordionContent>
                      <nav aria-label="Paper contents">
                        <ul className="max-h-56 space-y-2.5 overflow-y-auto text-sm text-[var(--lab-ink-soft)] lg:max-h-none">
                          {headings.map(({ id, title }) => (
                            <li key={id}>
                              <Link to="/research/$slug" params={{ slug: article.slug }} hash={id} resetScroll={false} className="block hover:text-[var(--lab-orange)] hover:underline">
                                {title}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </nav>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              ) : null}
              <dl className="space-y-6 border-t border-[var(--lab-line)] pt-6 text-[15px]">
                <div>
                  <dt className="text-[var(--lab-ink-soft)]">Category</dt>
                  <dd className="mt-1 text-[var(--lab-ink)]">{article.category ? (
                    <HashtagLink section="research" target={{ kind: "category", slug: article.category.slug, title: article.category.name }}>
                      {article.category.name}
                    </HashtagLink>
                  ) : "Research"}</dd>
                </div>
                {article.publishedAt ? (
                  <div>
                    <dt className="text-[var(--lab-ink-soft)]">Published</dt>
                    <dd className="mt-1 text-[var(--lab-ink)]">{formatFullDate(article.publishedAt)}</dd>
                  </div>
                ) : null}
                {article.tags.length > 0 ? (
                  <div>
                    <dt className="text-[var(--lab-ink-soft)]">Tags</dt>
                    <dd className="mt-1 text-[var(--lab-ink)]">
                      <ul aria-label="Article tags" className="flex flex-wrap gap-x-3 gap-y-1">
                        {article.tags.map(({ tag }) => (
                          <li key={tag.id}>
                            <HashtagLink section="research" target={{ kind: "tag", slug: tag.slug, title: tag.name }}>
                              #{tag.slug}
                            </HashtagLink>
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </aside>
          </div>
        </div>
      </article>

      {projects.length > 0 ? (
        <section aria-labelledby="informs-heading" className="dm-section mt-16 dm-section-rule">
          <div className="dm-shell">
            <SectionHeader
              headingId="informs-heading"
              title="Systems this informs"
              action={
                <Button asChild variant="outline" className={outlinePillClass}>
                  <Link to="/projects">View all projects</Link>
                </Button>
              }
            />
            <ul className="mt-12 border-b border-[var(--lab-line)]">
              {projects.map(({ project }) => (
                <li key={project.id}>
                  <Link to="/projects/$slug" params={{ slug: project.slug }} className="dm-row dm-link">
                    <span className="min-w-0">
                      <span className="block text-xl font-medium">{project.title}</span>
                      <span className="dm-body mt-1 block line-clamp-2">{project.description}</span>
                    </span>
                    <ArrowUpRight className="size-5 shrink-0" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {moreArticles.length > 0 ? (
        <section aria-labelledby="more-heading" className="dm-section dm-section-rule">
          <div className="dm-shell">
            <SectionHeader
              headingId="more-heading"
              title="More from this domain"
              action={
                <Button asChild variant="outline" className={outlinePillClass}>
                  <Link to="/research">View all research</Link>
                </Button>
              }
            />
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {moreArticles.map((item) => (
                <li key={item.id}>
                  <ResearchNewsItem article={item} className="min-h-56" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section aria-labelledby="inquiry-heading" className="dm-section dm-section-rule">
        <div className="dm-shell">
          <div className="mx-auto max-w-3xl text-center">
            <h2 id="inquiry-heading" className="dm-title">
              Working on a similar question?
            </h2>
            <p className="dm-subtitle mt-1">
              Send us a brief. We like problems that start as research.
            </p>
            <Button asChild className={`${primaryPillClass} mt-10`}>
              <Link to="/" hash="contact">
                Discuss this research
                <ArrowUpRight aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}
