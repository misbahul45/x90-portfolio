import { ArrowUpRight } from "lucide-react"
import { ZenoAvatar } from "#/components/zeno/ZenoAvatar"
import { startersFor } from "#/lib/zeno/conversation"
import type { ZenoPageKind } from "#/lib/zeno/conversation"

export function ZenoStarters({ kind, onAsk }: { kind: ZenoPageKind; onAsk: (prompt: string) => void }) {
  return (
    <div className="py-4">
      <ZenoAvatar className="zeno-float size-24" />
      <h2 className="mt-6 font-display text-3xl tracking-tight text-[var(--lab-ink)] sm:text-4xl">Hi, I’m Zeno.</h2>
      <p className="mt-3 max-w-[52ch] text-[15px] leading-relaxed text-[var(--lab-ink-soft)]">
        I answer from X90 Labs projects, research and services, show which page each claim comes from, and can draw a
        process as a flow.
      </p>
      <ul className="mt-8 divide-y divide-[var(--lab-line)] border-y border-[var(--lab-line)]">
        {startersFor(kind).map((prompt) => (
          <li key={prompt}>
            <button
              type="button"
              onClick={() => onAsk(prompt)}
              className="group flex w-full items-center justify-between gap-4 py-3 text-left text-[15px] text-[var(--lab-ink)] transition-colors hover:text-[var(--lab-orange)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lab-orange)]"
            >
              {prompt}
              <ArrowUpRight className="size-4 shrink-0 text-[var(--lab-ink-soft)] group-hover:text-[var(--lab-orange)]" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
