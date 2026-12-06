import { useState } from "react"
import { ArrowUpRight, Check, Copy, CornerDownRight, RotateCcw } from "lucide-react"
import { Button } from "#/components/ui/button"
import { ZenoAvatar } from "#/components/zeno/ZenoAvatar"
import { ZenoMarkdown } from "#/components/zeno/ZenoMarkdown"
import { ZenoSources } from "#/components/zeno/ZenoSources"
import { ZenoSourceLink } from "#/components/zeno/ZenoSourceLink"
import { followUpsFor } from "#/lib/zeno/conversation"
import type { ZenoMessage } from "#/lib/zeno/conversation"
import type { ZenoStage } from "#/lib/zeno/types"

const STAGE_LABEL: Record<ZenoStage, string> = {
  retrieving: "Searching X90 Labs pages…",
  writing: "Writing the answer…",
}

const ACTION_CLASS = "text-[var(--lab-ink-soft)] hover:bg-transparent hover:text-[var(--lab-orange)]"

export function ZenoMessageItem({
  message,
  stage,
  isLast,
  onAsk,
  onRegenerate,
  onNavigate,
  projectInquiry,
}: {
  message: ZenoMessage
  stage: ZenoStage | null
  isLast: boolean
  onAsk: (prompt: string) => void
  onRegenerate: () => void
  onNavigate: () => void
  projectInquiry: boolean
}) {
  const [copied, setCopied] = useState(false)

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-[var(--lab-card-elevated)] px-4 py-2.5 text-[15px] leading-relaxed text-[var(--lab-ink)]">
          {message.content}
        </p>
      </div>
    )
  }

  const streaming = message.status === "streaming"
  const failed = message.status === "error"

  function copy(): void {
    void navigator.clipboard.writeText(message.content).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    })
  }

  return (
    <div className="flex items-start gap-3">
      <ZenoAvatar mood={failed ? "error" : streaming ? "thinking" : "idle"} className="mt-0.5 size-8" />
      <div className="min-w-0 flex-1">
        <span className="sr-only">Zeno said:</span>
        {message.content ? (
          <ZenoMarkdown
            source={message.content}
            sources={message.sources}
            streaming={streaming}
            onNavigate={onNavigate}
          />
        ) : null}
        {streaming && !message.content ? (
          <p role="status" className="pt-1 text-sm text-[var(--lab-ink-soft)] motion-safe:animate-pulse">
            {STAGE_LABEL[stage ?? "retrieving"]}
          </p>
        ) : null}
        {message.status === "stopped" ? (
          <p className="mt-2 text-sm text-[var(--lab-ink-soft)]">Stopped.</p>
        ) : null}
        {failed ? (
          <p role="alert" className="mt-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-[var(--lab-ink)]">
            {message.errorText}
          </p>
        ) : null}
        {streaming ? null : (
          <>
            <ZenoSources content={message.content} sources={message.sources} onNavigate={onNavigate} />
            {isLast && projectInquiry && message.status === "done" && message.sources.some(({ url }) => url === "/#contact") ? (
              <Button asChild variant="outline" size="sm" className="mt-4">
                <ZenoSourceLink url="/#contact" onNavigate={onNavigate}>
                  Send a project brief <ArrowUpRight aria-hidden />
                </ZenoSourceLink>
              </Button>
            ) : null}
            <div className="mt-2 flex flex-wrap items-center gap-1">
              {message.content ? (
                <Button type="button" variant="ghost" size="xs" onClick={copy} className={ACTION_CLASS}>
                  {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              ) : null}
              {isLast ? (
                <Button type="button" variant="ghost" size="xs" onClick={onRegenerate} className={ACTION_CLASS}>
                  <RotateCcw aria-hidden />
                  {failed ? "Try again" : "Regenerate"}
                </Button>
              ) : null}
            </div>
            {isLast && message.status === "done" ? (
              <ul className="mt-3 space-y-0.5">
                {followUpsFor(message.sources).map((prompt) => (
                  <li key={prompt}>
                    <button
                      type="button"
                      onClick={() => onAsk(prompt)}
                      className="flex items-start gap-2 rounded-md py-1 text-left text-sm text-[var(--lab-ink-soft)] transition-colors hover:text-[var(--lab-orange)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lab-orange)]"
                    >
                      <CornerDownRight className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                      {prompt}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}
