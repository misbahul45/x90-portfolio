import { ArrowUpRight } from "lucide-react"
import { describeSource } from "#/components/zeno/source-labels"
import { ZenoSourceLink } from "#/components/zeno/ZenoSourceLink"
import { citedNumbers } from "#/lib/zeno/citations"
import type { ZenoSource } from "#/lib/zeno/types"

const RELATED_LIMIT = 3

export function ZenoSources({
  content,
  sources,
  onNavigate,
}: {
  content: string
  sources: ZenoSource[]
  onNavigate: () => void
}) {
  const cited = citedNumbers(content, sources.length)
  const shown = cited.length > 0 ? sources.filter((source) => cited.includes(source.n)) : sources.slice(0, RELATED_LIMIT)
  if (shown.length === 0) return null

  return (
    <section className="mt-4">
      <h3 className="text-sm font-semibold text-[var(--lab-ink)]">{cited.length > 0 ? "Sources" : "Related pages"}</h3>
      <ol className="mt-1.5 divide-y divide-[var(--lab-line)] border-y border-[var(--lab-line)]">
        {shown.map((source) => (
          <li key={source.id}>
            <ZenoSourceLink
              url={source.url}
              onNavigate={onNavigate}
              className="group flex items-center gap-3 py-2 text-[var(--lab-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lab-orange)]"
            >
              <span className="w-4 shrink-0 text-right font-mono text-xs text-[var(--lab-orange)]">{source.n}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-medium group-hover:text-[var(--lab-orange)]">
                  {source.title}
                </span>
                <span className="block truncate text-xs text-[var(--lab-ink-soft)]">{describeSource(source)}</span>
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-[var(--lab-ink-soft)] group-hover:text-[var(--lab-orange)]" aria-hidden />
            </ZenoSourceLink>
          </li>
        ))}
      </ol>
    </section>
  )
}
