import { Suspense, createContext, lazy, useContext, useEffect, useRef, useState } from "react"
import { ZenoAvatar } from "#/components/zeno/ZenoAvatar"
import { conversationKey, describePage } from "#/lib/zeno/conversation"
import type { ReactNode } from "react"

const OpenZenoContext = createContext<{ show: (trigger: HTMLElement) => void; ready: boolean }>({
  show: () => {},
  ready: false,
})

export function useOpenZeno() {
  return useContext(OpenZenoContext)
}

const loadDialog = () => import("#/components/zeno/ZenoDialog")

const ZenoDialog = lazy(() => loadDialog().then((module) => ({ default: module.ZenoDialog })))

export function ZenoLauncher({ currentPath, children }: { currentPath: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [ready, setReady] = useState(false)
  const triggerRef = useRef<HTMLElement | null>(null)
  const storageKey = conversationKey(describePage(currentPath))

  useEffect(() => setReady(true), [])

  function show(trigger: HTMLElement): void {
    triggerRef.current = trigger
    setMounted(true)
    setOpen(true)
  }

  return (
    <OpenZenoContext.Provider value={{ show, ready }}>
      {children}
      <button
        type="button"
        disabled={!ready}
        onClick={(event) => show(event.currentTarget)}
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
          <ZenoDialog
            key={storageKey}
            open={open}
            onOpenChange={setOpen}
            currentPath={currentPath}
            storageKey={storageKey}
            restoreFocus={() => {
              if (triggerRef.current?.isConnected) triggerRef.current.focus()
            }}
          />
        </Suspense>
      ) : null}
    </OpenZenoContext.Provider>
  )
}
