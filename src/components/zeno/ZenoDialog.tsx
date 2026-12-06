import { useEffect, useRef, useState } from "react"
import { ArrowDown, SquarePen } from "lucide-react"
import { Button } from "#/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "#/components/ui/dialog"
import { ZenoAvatar } from "#/components/zeno/ZenoAvatar"
import { ZenoComposer } from "#/components/zeno/ZenoComposer"
import { ZenoMessageItem } from "#/components/zeno/ZenoMessageItem"
import { ZenoStarters } from "#/components/zeno/ZenoStarters"
import { useZeno } from "#/hooks/useZeno"
import { useArticle } from "#/hooks/useArticles"
import { useProject } from "#/hooks/useProjects"
import { describePage, wantsProjectHelp } from "#/lib/zeno/conversation"

const STICK_DISTANCE = 80

export function ZenoDialog({
  open,
  onOpenChange,
  currentPath,
  storageKey,
  restoreFocus,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentPath: string
  storageKey: string
  restoreFocus: () => void
}) {
  const { messages, stage, streaming, ask, regenerate, stop, reset } = useZeno(currentPath, storageKey)
  const page = describePage(currentPath)
  const article = useArticle(page.kind === "research" ? page.slug ?? "" : "")
  const project = useProject(page.kind === "project" ? page.slug ?? "" : "")
  const title = article.data?.title ?? project.data?.title
  const titleRef = useRef<HTMLHeadingElement>(null)
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const [pinned, setPinned] = useState(true)

  useEffect(() => {
    const element = scrollerRef.current
    if (element && pinned) element.scrollTop = element.scrollHeight
  }, [messages, open, pinned])

  function trackScroll(): void {
    const element = scrollerRef.current
    if (!element) return
    setPinned(element.scrollHeight - element.scrollTop - element.clientHeight < STICK_DISTANCE)
  }

  function send(prompt: string): void {
    setPinned(true)
    ask(prompt)
  }

  const close = (): void => onOpenChange(false)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          titleRef.current?.focus()
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          restoreFocus()
        }}
        className="flex h-dvh w-screen max-w-none flex-col gap-0 overflow-hidden rounded-none border-[var(--lab-line)] bg-[var(--lab-bg)] p-0 shadow-[0_40px_120px_-24px_var(--lab-shadow)] motion-reduce:animate-none sm:h-[min(760px,calc(100dvh-2rem))] sm:w-[min(760px,calc(100vw-2rem))] sm:!max-w-[760px] sm:rounded-2xl"
      >
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-[var(--lab-line)] pl-4 pr-14 sm:pl-6">
          <ZenoAvatar mood={streaming ? "thinking" : "idle"} className="size-9" />
          <div className="min-w-0 flex-1">
            <DialogTitle ref={titleRef} tabIndex={-1} className="font-display text-lg font-medium leading-tight text-[var(--lab-ink)] outline-none">Zeno</DialogTitle>
            <DialogDescription className="truncate text-xs text-[var(--lab-ink-soft)]" title={title}>{title ?? "Your guide to X90 Labs"}</DialogDescription>
          </div>
          {messages.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={reset}
              className="text-[var(--lab-ink-soft)] hover:bg-transparent hover:text-[var(--lab-orange)]"
            >
              <SquarePen aria-hidden />
              New chat
            </Button>
          ) : null}
        </header>
        <div className="relative min-h-0 flex-1">
          <div ref={scrollerRef} onScroll={trackScroll} className="h-full overflow-y-auto overscroll-contain px-4 py-6 sm:px-6">
            <div className="mx-auto w-full max-w-[720px]">
              {messages.length === 0 ? (
                <ZenoStarters kind={page.kind} onAsk={send} />
              ) : (
                <div className="flex flex-col gap-6">
                  {messages.map((entry, index) => (
                    <ZenoMessageItem
                      key={entry.id}
                      message={entry}
                      stage={stage}
                      isLast={index === messages.length - 1}
                      onAsk={send}
                      onRegenerate={() => {
                        setPinned(true)
                        regenerate()
                      }}
                      onNavigate={close}
                      projectInquiry={wantsProjectHelp(messages[index - 1]?.content ?? "")}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
          {!pinned && messages.length > 0 ? (
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Jump to latest message"
              onClick={() => setPinned(true)}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border-[var(--lab-line-strong)] bg-[var(--lab-card)] shadow-md"
            >
              <ArrowDown aria-hidden />
            </Button>
          ) : null}
        </div>
        <ZenoComposer
          streaming={streaming}
          placeholder={page.kind === "research" ? "Ask about this research" : page.kind === "project" ? "Ask about this project" : "Ask about X90 Labs"}
          onAsk={send}
          onStop={stop}
        />
      </DialogContent>
    </Dialog>
  )
}
