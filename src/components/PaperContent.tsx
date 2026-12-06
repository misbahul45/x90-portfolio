import { Children } from "react"
import Markdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { HashtagText } from "#/components/HashtagLink"
import { CodeBlockFrame } from "#/components/editor/CodeBlock"
import { getPaperHeadings, paperBody } from "#/lib/domain/article-paper"
import { cn } from "#/lib/utils"
import type { ReactNode } from "react"
import type { Components } from "react-markdown"
import type { HashtagLinks } from "#/components/HashtagLink"

function cellAlignment(alignment?: string): string {
  if (alignment === "right") return "text-right"
  if (alignment === "center") return "text-center"
  return "text-left"
}

export function PaperContent({ markdown, hashtagLinks }: { markdown: string; hashtagLinks?: HashtagLinks }) {
  const body = paperBody(markdown)
  const headings = new Map(getPaperHeadings(body).map((heading) => [heading.line, heading]))

  function withHashtags(children: ReactNode): ReactNode {
    return Children.map(children, (child) =>
      typeof child === "string" ? <HashtagText text={child} links={hashtagLinks} /> : child,
    )
  }

  function heading(Tag: "h2" | "h3" | "h4" | "h5" | "h6", className: string): NonNullable<Components["h2"]> {
    return ({ node, children }) => (
      <Tag id={headings.get(node?.position?.start.line ?? 0)?.id} className={className}>{children}</Tag>
    )
  }

  const section = "scroll-mt-28 mt-12 mb-3 font-display text-2xl font-medium tracking-tight sm:text-[1.75rem]"
  const subsection = "scroll-mt-28 mt-8 mb-2 text-lg font-semibold"
  const components: Components = {
    h1: heading("h2", section),
    h2: heading("h2", section),
    h3: heading("h3", subsection),
    h4: heading("h4", subsection),
    h5: heading("h5", subsection),
    h6: heading("h6", subsection),
    p: ({ children }) => <p className="my-4 max-w-[72ch] leading-[1.8]">{withHashtags(children)}</p>,
    ul: ({ children }) => <ul className="my-5 list-disc space-y-2 pl-6">{children}</ul>,
    ol: ({ children, start }) => <ol start={start} className="my-5 list-decimal space-y-2 pl-6">{children}</ol>,
    li: ({ children }) => <li>{withHashtags(children)}</li>,
    a: ({ href, children }) => <a href={href} className="text-[var(--lab-orange)] underline underline-offset-4">{children}</a>,
    hr: () => <hr className="my-8 border-[var(--lab-line)]" />,
    blockquote: ({ children }) => <blockquote className="my-6 border-l border-[var(--lab-line-strong)] pl-5 text-[var(--lab-ink-soft)]">{children}</blockquote>,
    pre: ({ node }) => {
      const code = node?.children[0]
      if (code?.type !== "element") return null
      const language = code.properties.className
      const text = code.children.map((child) => child.type === "text" ? child.value : "").join("").replace(/\n$/, "")
      return <CodeBlockFrame code={text} language={Array.isArray(language) ? String(language[0]).replace("language-", "") : "text"} copyable />
    },
    code: ({ children }) => <code className="font-mono text-[0.88em]">{children}</code>,
    table: ({ children }) => (
      <div role="region" aria-label="Research data table" tabIndex={0} className="my-6 max-w-full overflow-x-auto rounded-lg border border-[var(--lab-line)] focus-visible:outline-2 focus-visible:outline-[var(--lab-orange)]">
        <table className="w-full min-w-max border-collapse text-sm tabular-nums">{children}</table>
      </div>
    ),
    th: ({ children, style }) => <th className={cn("border-b border-[var(--lab-line)] bg-[var(--lab-card)] px-4 py-3 font-semibold", cellAlignment(style?.textAlign))}>{children}</th>,
    td: ({ children, style }) => <td className={cn("border-b border-[var(--lab-line)] px-4 py-2.5", cellAlignment(style?.textAlign))}>{withHashtags(children)}</td>,
  }

  return (
    <div className="min-w-0 break-words text-[16px] leading-relaxed text-[var(--lab-ink)] sm:text-[17px] [&>:first-child]:mt-0">
      <Markdown remarkPlugins={[remarkGfm]} skipHtml components={components}>{body}</Markdown>
    </div>
  )
}
