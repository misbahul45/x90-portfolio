import { useState } from "react"
import { ArrowUpRight } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover"
import { describeSource } from "#/components/zeno/source-labels"
import { ZenoSourceLink } from "#/components/zeno/ZenoSourceLink"
import type { ZenoSource } from "#/lib/zeno/types"

export function ZenoCitation({ source, onNavigate }: { source: ZenoSource; onNavigate: () => void }) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Source ${source.n}: ${source.title}`}
          className="relative -top-[0.45em] mx-px inline cursor-pointer rounded-sm px-[3px] font-mono text-[0.72em] font-semibold leading-none text-[var(--lab-orange)] underline-offset-2 hover:bg-[var(--lab-orange-soft)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lab-orange)] data-[state=open]:bg-[var(--lab-orange-soft)]"
        >
          {source.n}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        collisionPadding={12}
        className="w-[min(320px,calc(100vw-2rem))] border-[var(--lab-line-strong)] bg-[var(--lab-card)] text-[var(--lab-ink)]"
      >
        <p className="text-sm font-medium leading-snug">{source.title}</p>
        <p className="mt-0.5 text-xs text-[var(--lab-ink-soft)]">{describeSource(source)}</p>
        <p className="mt-2 line-clamp-4 text-[13px] leading-relaxed text-[var(--lab-ink-soft)]">{source.excerpt}</p>
        <ZenoSourceLink
          url={source.url}
          onNavigate={() => {
            setOpen(false)
            onNavigate()
          }}
          className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-[var(--lab-orange)] hover:underline"
        >
          Open page
          <ArrowUpRight className="size-3.5" aria-hidden />
        </ZenoSourceLink>
      </PopoverContent>
    </Popover>
  )
}
