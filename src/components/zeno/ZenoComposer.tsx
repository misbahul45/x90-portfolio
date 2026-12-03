import { useEffect, useRef, useState } from "react"
import { ArrowUp, Square } from "lucide-react"
import { Button } from "#/components/ui/button"
import { Textarea } from "#/components/ui/textarea"
import { ZENO_MAX_INPUT } from "#/lib/zeno/types"

const COUNTER_FROM = ZENO_MAX_INPUT - 300

export function ZenoComposer({
  streaming,
  onAsk,
  onStop,
}: {
  streaming: boolean
  onAsk: (prompt: string) => void
  onStop: () => void
}) {
  const [value, setValue] = useState("")
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  function submit(): void {
    if (streaming || !value.trim()) return
    onAsk(value.trim())
    setValue("")
  }

  return (
    <div className="border-t border-[var(--lab-line)] bg-[var(--lab-bg)] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
      <form
        className="mx-auto flex w-full max-w-[720px] items-end gap-2 rounded-xl border border-[var(--lab-line-strong)] bg-[var(--lab-card)] p-1.5 transition-colors focus-within:border-[var(--lab-orange)]"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <Textarea
          ref={inputRef}
          value={value}
          rows={1}
          maxLength={ZENO_MAX_INPUT}
          aria-label="Message Zeno"
          placeholder="Ask Zeno about X90 Labs"
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
            event.preventDefault()
            submit()
          }}
          className="max-h-40 min-h-9 resize-none border-0 bg-transparent px-2.5 py-1.5 text-base leading-relaxed text-[var(--lab-ink)] caret-[var(--lab-orange)] shadow-none placeholder:text-[var(--lab-ink-soft)] focus-visible:ring-0 md:text-[15px] dark:bg-transparent"
        />
        {streaming ? (
          <Button type="button" size="icon" variant="outline" onClick={onStop} aria-label="Stop answering">
            <Square className="size-3.5" aria-hidden />
          </Button>
        ) : (
          <Button type="submit" size="icon" disabled={!value.trim()} aria-label="Send message">
            <ArrowUp aria-hidden />
          </Button>
        )}
      </form>
      <p className="mx-auto mt-1.5 flex max-w-[720px] justify-between gap-3 text-xs text-[var(--lab-ink-soft)]">
        <span>Zeno can be wrong. Open the cited pages to check.</span>
        {value.length >= COUNTER_FROM ? (
          <span className="tabular-nums">
            {value.length}/{ZENO_MAX_INPUT}
          </span>
        ) : null}
      </p>
    </div>
  )
}
