import { HashtagLink } from "#/components/HashtagLink"
import { useDebouncedValue } from "#/hooks/useDebouncedValue"
import { useHashtagTargets } from "#/hooks/usePublicTopics"
import { getContentHashtags } from "#/lib/tiptap-renderer"
import type { HashtagSection } from "#/components/HashtagLink"

export function ContentHashtagPreview({
  content,
  summary,
  section,
}: {
  content: string
  summary: string
  section: HashtagSection
}) {
  const debouncedContent = useDebouncedValue(content)
  const debouncedSummary = useDebouncedValue(summary)
  const slugs = getContentHashtags(debouncedContent, debouncedSummary)
  const links = useHashtagTargets(slugs)

  return (
    <div className="space-y-2 text-sm text-[var(--lab-ink-soft)]">
      <p>Type #rag or #project-a to link to an existing category, tag, or published page.</p>
      {slugs.length > 0 ? (
        <div aria-live="polite">
          {links.isPending ? <p>Checking hashtag links…</p> : links.isError ? <p>Hashtag preview is unavailable.</p> : (
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              {slugs.map((slug) => {
                const target = Object.hasOwn(links.data, slug) ? links.data[slug] : undefined
                return (
                  <li key={slug} className="flex flex-wrap gap-x-1">
                    {target ? <HashtagLink target={target} section={section} preview>#{slug}</HashtagLink> : <span>#{slug}</span>}
                    <span>{target ? `→ ${target.title}` : "· No public match yet"}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
