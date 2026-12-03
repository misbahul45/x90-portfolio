import { Suspense, lazy, useEffect, useState } from "react"
import { ZenoAvatar } from "#/components/zeno/ZenoAvatar"
import { ZENO_OPEN_EVENT } from "#/lib/zeno/types"

const loadDialog = () => import("#/components/zeno/ZenoDialog")

const ZenoDialog = lazy(() => loadDialog().then((module) => ({ default: module.ZenoDialog })))

export function ZenoLauncher({ currentPath }: { currentPath: string }) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  function show(): void {
    setMounted(true)
    setOpen(true)
  }

  useEffect(() => {
    document.addEventListener(ZENO_OPEN_EVENT, show)
    return () => document.removeEventListener(ZENO_OPEN_EVENT, show)
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={show}
        onPointerEnter={() => void loadDialog()}
        onFocus={() => void loadDialog()}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="group fixed bottom-5 right-5 z-40 inline-flex h-14 items-center gap-2.5 rounded-2xl border border-[var(--lab-line-strong)] bg-[var(--lab-card)] pl-2.5 pr-4 text-[15px] font-medium text-[var(--lab-ink)] shadow-[0_12px_32px_-12px_var(--lab-shadow)] transition-colors hover:border-[var(--lab-orange)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lab-orange)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--lab-bg)]"
      >
        <ZenoAvatar className="size-9 transition-transform duration-300 motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110" />
        Ask Zeno
      </button>
      {mounted ? (
        <Suspense fallback={null}>
          <ZenoDialog open={open} onOpenChange={setOpen} currentPath={currentPath} />
        </Suspense>
      ) : null}
    </>
  )
}
