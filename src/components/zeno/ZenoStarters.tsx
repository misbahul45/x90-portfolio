import { ArrowUpRight, BookOpen, Compass, GitBranch, Handshake } from "lucide-react"
import { Button } from "#/components/ui/button"
import { ZenoAvatar } from "#/components/zeno/ZenoAvatar"
import { startersFor } from "#/lib/zeno/conversation"
import type { ZenoPageKind } from "#/lib/zeno/conversation"

const promptIcons = [BookOpen, GitBranch, Compass, Handshake]

export function ZenoStarters({ kind, onAsk }: { kind: ZenoPageKind; onAsk: (prompt: string) => void }) {
  const reading = kind === "research"
  const project = kind === "project"
  return (
    <div className="px-1 py-4 sm:px-3 sm:py-8">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
        <ZenoAvatar className="zeno-float size-16 shrink-0 sm:size-20" />
        <div>
          <h2 className="text-balance font-display text-3xl tracking-tight text-[var(--lab-ink)] sm:text-4xl">
            {reading ? "Read the research with Zeno" : project ? "Get inside this project" : "Explore X90 Labs with Zeno"}
          </h2>
          <p className="mt-2 max-w-[54ch] text-[15px] leading-relaxed text-[var(--lab-ink-soft)]">
            {reading
              ? "Trace an answer back to the paper, or see which published projects put the idea to work."
              : project
                ? "Follow the decisions behind this build. If you’re planning something similar, we can work through what to put in a brief."
                : "Find a relevant project, understand our research, or work out what your team needs to build."}
          </p>
        </div>
      </div>
      <ul className="mt-7 divide-y divide-[var(--lab-line)] border-y border-[var(--lab-line)]">
        {startersFor(kind).map((prompt, index) => {
          const Icon = promptIcons[index]
          return (
            <li key={prompt}>
              <Button
                type="button"
                variant="ghost"
                onClick={() => onAsk(prompt)}
                className="group h-auto min-h-12 w-full justify-start gap-3 rounded-none px-2 py-2.5 text-left text-[15px] font-normal whitespace-normal text-[var(--lab-ink)] hover:bg-[var(--lab-card)] hover:text-[var(--lab-orange)]"
              >
                <Icon className="size-4 shrink-0 text-[var(--lab-orange)]" aria-hidden />
                <span className="flex-1">{prompt}</span>
                <ArrowUpRight className="size-4 shrink-0 text-[var(--lab-ink-soft)] group-hover:text-[var(--lab-orange)]" aria-hidden />
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
