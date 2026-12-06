import { ArrowUpRight } from "lucide-react"
import { Button } from "#/components/ui/button"
import { ZenoAvatar } from "#/components/zeno/ZenoAvatar"
import { useOpenZeno } from "#/components/zeno/ZenoLauncher"

export function ZenoPageAssist({ kind }: { kind: "research" | "project" }) {
  const { show, ready } = useOpenZeno()
  return (
    <div className="mt-8 flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-3 border-y border-[var(--lab-line)] py-3.5">
      <ZenoAvatar className="size-9 shrink-0" />
      <p className="mr-auto min-w-[12rem] flex-1 text-sm text-[var(--lab-ink-soft)]">
        {kind === "research" ? "Ask about the method, findings, or limitations." : "Explore the architecture or talk through a similar build."}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-haspopup="dialog"
        disabled={!ready}
        onClick={(event) => show(event.currentTarget)}
      >
        {kind === "research" ? "Read with Zeno" : "Explore with Zeno"}
        <ArrowUpRight aria-hidden />
      </Button>
    </div>
  )
}
