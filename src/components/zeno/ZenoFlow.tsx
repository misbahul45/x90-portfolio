import { useEffect, useId, useRef, useState } from "react"
import { Check, Copy } from "lucide-react"
import { Button } from "#/components/ui/button"
import { FLOW_NODE_HEIGHT, FLOW_NODE_WIDTH, layoutFlowchart } from "#/lib/zeno/flowchart"
import type { Flowchart, FlowShape } from "#/lib/zeno/flowchart"
import { cn } from "#/lib/utils"

const MIN_SCALE = 0.72
const DEFAULT_WIDTH = 600

const SHAPE_CLASS: Record<FlowShape, string> = {
  box: "rounded-lg border-[var(--lab-line-strong)]",
  round: "rounded-[30px] border-[var(--lab-line-strong)]",
  decision: "rounded-lg border-[var(--lab-orange)]",
}

export function ZenoFlow({ chart, source }: { chart: Flowchart; source: string }) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(DEFAULT_WIDTH)
  const [copied, setCopied] = useState(false)
  const markerId = `zeno-arrow-${useId().replace(/[^a-zA-Z0-9]/g, "")}`

  useEffect(() => {
    const element = frameRef.current
    if (!element || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const preferred = layoutFlowchart(chart, chart.direction)
  const layout =
    chart.direction === "LR" && preferred.width * MIN_SCALE > width ? layoutFlowchart(chart, "TD") : preferred
  const scale = Math.max(MIN_SCALE, Math.min(1, width / layout.width))
  const labels = new Map(chart.nodes.map((node) => [node.id, node.label]))

  function copy(): void {
    void navigator.clipboard.writeText(source).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    })
  }

  return (
    <figure className="my-4 rounded-xl border border-[var(--lab-line)] bg-[var(--lab-card)] p-4">
      <ul className="sr-only">
        {chart.edges.map((edge, index) => (
          <li key={`${edge.from}-${edge.to}-${index}`}>
            {labels.get(edge.from)} leads to {labels.get(edge.to)}
            {edge.label ? ` (${edge.label})` : ""}
          </li>
        ))}
      </ul>
      <div ref={frameRef} aria-hidden className="overflow-x-auto">
        <div className="relative mx-auto" style={{ width: layout.width * scale, height: layout.height * scale }}>
          <div
            className="absolute left-0 top-0 origin-top-left"
            style={{ width: layout.width, height: layout.height, transform: `scale(${scale})` }}
          >
            <svg width={layout.width} height={layout.height} className="absolute inset-0 overflow-visible">
              <defs>
                <marker id={markerId} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
                  <path d="M 0 0 L 8 4 L 0 8 z" className="fill-[var(--lab-orange)]" />
                </marker>
              </defs>
              {layout.edges.map((edge) => (
                <path
                  key={edge.key}
                  d={edge.path}
                  markerEnd={`url(#${markerId})`}
                  strokeDasharray={edge.dashed ? "5 4" : undefined}
                  strokeWidth="1.5"
                  className="fill-none stroke-[var(--lab-ink-soft)]"
                />
              ))}
            </svg>
            {layout.nodes.map((node) => (
              <div
                key={node.id}
                className={cn(
                  "absolute flex items-center justify-center border bg-[var(--lab-bg)] px-3 text-center",
                  SHAPE_CLASS[node.shape],
                )}
                style={{ left: node.x, top: node.y, width: FLOW_NODE_WIDTH, height: FLOW_NODE_HEIGHT }}
              >
                <span title={node.label} className="line-clamp-2 text-[12.5px] font-medium leading-tight text-[var(--lab-ink)]">
                  {node.label}
                </span>
              </div>
            ))}
            {layout.edges.map((edge) =>
              edge.label ? (
                <span
                  key={`label-${edge.key}`}
                  className="absolute max-w-[110px] -translate-x-1/2 -translate-y-1/2 truncate bg-[var(--lab-card)] px-1 text-[11px] text-[var(--lab-ink-soft)]"
                  style={{ left: edge.labelX, top: edge.labelY }}
                >
                  {edge.label}
                </span>
              ) : null,
            )}
          </div>
        </div>
      </div>
      <figcaption className="mt-2 flex justify-end">
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={copy}
          className="text-[var(--lab-ink-soft)] hover:bg-transparent hover:text-[var(--lab-orange)]"
        >
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? "Copied" : "Copy diagram source"}
        </Button>
      </figcaption>
    </figure>
  )
}
