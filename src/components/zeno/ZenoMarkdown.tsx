import { createContext, useContext } from "react"
import Markdown from "react-markdown"
import type { Components, ExtraProps, Options } from "react-markdown"
import remarkGfm from "remark-gfm"
import { CodeBlockFrame } from "#/components/editor/CodeBlock/CodeBlockView"
import { ZenoCitation } from "#/components/zeno/ZenoCitation"
import { ZenoFlow } from "#/components/zeno/ZenoFlow"
import { ZenoSourceLink } from "#/components/zeno/ZenoSourceLink"
import { CITATION_HREF, remarkCitations } from "#/lib/zeno/citations"
import { parseFlowchart } from "#/lib/zeno/flowchart"
import type { ZenoSource } from "#/lib/zeno/types"

type MarkdownScope = {
  sources: ZenoSource[]
  openBlockEnd: number | null
  onNavigate: () => void
}

const Scope = createContext<MarkdownScope>({ sources: [], openBlockEnd: null, onNavigate: () => {} })

const FLOW_LANGUAGES = new Set(["mermaid", "flow", "flowchart"])

const LINK_CLASS = "font-medium text-[var(--lab-orange)] underline underline-offset-4"

function Anchor({ href = "", children }: React.ComponentProps<"a">) {
  const { sources, onNavigate } = useContext(Scope)
  if (href.startsWith(CITATION_HREF)) {
    const source = sources[Number(href.slice(CITATION_HREF.length)) - 1]
    return source ? <ZenoCitation source={source} onNavigate={onNavigate} /> : null
  }
  const known = sources.some((source) => source.url === href)
  return known ? (
    <ZenoSourceLink url={href} onNavigate={onNavigate} className={LINK_CLASS}>
      {children}
    </ZenoSourceLink>
  ) : (
    <span>{children}</span>
  )
}

function Fence({ node }: React.ComponentProps<"pre"> & ExtraProps) {
  const { openBlockEnd } = useContext(Scope)
  const code = node?.children[0]
  if (!code || code.type !== "element") return null
  const classes = code.properties.className
  const language = Array.isArray(classes) ? String(classes[0] ?? "").replace("language-", "") : ""
  const text = code.children
    .map((child) => (child.type === "text" ? child.value : ""))
    .join("")
    .replace(/\n$/, "")

  const isFlow = FLOW_LANGUAGES.has(language) || (!language && /^(flowchart|graph)\s/.test(text))
  if (isFlow) {
    const stillOpen = openBlockEnd !== null && (node.position?.end.offset ?? 0) >= openBlockEnd
    if (stillOpen) {
      return (
        <p role="status" className="my-4 rounded-xl border border-dashed border-[var(--lab-line-strong)] px-4 py-6 text-center text-sm text-[var(--lab-ink-soft)]">
          Drawing the flow…
        </p>
      )
    }
    const chart = parseFlowchart(text)
    if (chart) return <ZenoFlow chart={chart} source={text} />
  }
  return <CodeBlockFrame code={text} language={language || "text"} copyable />
}

const COMPONENTS: Components = {
  a: Anchor,
  pre: Fence,
  p: ({ children }) => <p className="my-2.5 leading-[1.7]">{children}</p>,
  h1: ({ children }) => <h3 className="mb-2 mt-5 text-lg font-semibold tracking-tight">{children}</h3>,
  h2: ({ children }) => <h3 className="mb-2 mt-5 text-lg font-semibold tracking-tight">{children}</h3>,
  h3: ({ children }) => <h4 className="mb-1.5 mt-4 text-base font-semibold">{children}</h4>,
  h4: ({ children }) => <h4 className="mb-1.5 mt-4 text-[15px] font-semibold">{children}</h4>,
  ul: ({ children }) => <ul className="my-2.5 list-disc space-y-1 pl-5 marker:text-[var(--lab-orange)]">{children}</ul>,
  ol: ({ children }) => <ol className="my-2.5 list-decimal space-y-1 pl-5 marker:text-[var(--lab-ink-soft)]">{children}</ol>,
  li: ({ children }) => <li className="leading-[1.65]">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-3 rounded-lg bg-[var(--lab-card)] px-4 py-1 text-[var(--lab-ink-soft)]">{children}</blockquote>
  ),
  hr: () => <hr className="my-4 border-[var(--lab-line)]" />,
  code: ({ children }) => (
    <code className="rounded border border-[var(--lab-line)] bg-[var(--lab-card)] px-1.5 py-0.5 font-mono text-[0.85em]">
      {children}
    </code>
  ),
  img: ({ alt }) => <span>{alt}</span>,
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto rounded-lg border border-[var(--lab-line)]">
      <table className="w-full border-collapse text-left text-[13.5px] tabular-nums [overflow-wrap:normal]">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b border-[var(--lab-line)] bg-[var(--lab-card)] px-3 py-2 font-semibold">{children}</th>,
  td: ({ children }) => <td className="border-b border-[var(--lab-line)] px-3 py-2 align-top">{children}</td>,
}

function openBlockEndOf(source: string, streaming: boolean): number | null {
  if (!streaming) return null
  const fences = source.split("\n").filter((line) => /^\s*```/.test(line)).length
  return fences % 2 === 1 ? source.trimEnd().length : null
}

export function ZenoMarkdown({
  source,
  sources,
  streaming = false,
  onNavigate,
}: {
  source: string
  sources: ZenoSource[]
  streaming?: boolean
  onNavigate: () => void
}) {
  const plugins: Options["remarkPlugins"] = [remarkGfm, [remarkCitations, { count: sources.length }]]

  return (
    <Scope.Provider value={{ sources, openBlockEnd: openBlockEndOf(source, streaming), onNavigate }}>
      <div className="text-[15px] text-[var(--lab-ink)] [&>:first-child]:mt-0 [&>:last-child]:mb-0">
        <Markdown remarkPlugins={plugins} components={COMPONENTS}>
          {source}
        </Markdown>
      </div>
    </Scope.Provider>
  )
}
