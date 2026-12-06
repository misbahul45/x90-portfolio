import { Suspense, lazy, useId, useState } from "react"
import { PaperContent } from "#/components/PaperContent"
import { Button } from "#/components/ui/button"
import { Label } from "#/components/ui/label"
import { Skeleton } from "#/components/ui/skeleton"
import { Textarea } from "#/components/ui/textarea"
import { readPaper, writePaper } from "#/lib/domain/article-paper"

const RichEditor = lazy(() => import("#/components/admin/RichEditor").then((module) => ({ default: module.RichEditor })))

export function ArticleContentEditor({ content, onChange }: { content: string; onChange: (value: string) => void }) {
  const id = useId()
  const paper = readPaper(content)
  const [richDraft, setRichDraft] = useState("")
  const [paperDraft, setPaperDraft] = useState("")
  const [preview, setPreview] = useState(false)
  const isPaper = paper !== null

  function changeFormat(toPaper: boolean): void {
    if (toPaper === isPaper) return
    if (isPaper) {
      setPaperDraft(paper)
      onChange(richDraft)
    } else {
      setRichDraft(content)
      onChange(writePaper(paperDraft))
    }
    setPreview(false)
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor={isPaper && !preview ? id : undefined}>Article content</Label>
        <div role="group" aria-label="Article format" className="flex gap-1">
          <Button type="button" size="sm" variant={isPaper ? "ghost" : "outline"} aria-pressed={!isPaper} onClick={() => changeFormat(false)}>Rich text</Button>
          <Button type="button" size="sm" variant={isPaper ? "outline" : "ghost"} aria-pressed={isPaper} onClick={() => changeFormat(true)}>Research paper</Button>
        </div>
      </div>
      {isPaper ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-[var(--lab-ink-soft)]">Paste Markdown with headings, tables, and references. The title field supplies the page heading.</p>
            <Button type="button" variant="outline" size="sm" onClick={() => setPreview(!preview)}>
              {preview ? "Edit Markdown" : "Preview paper"}
            </Button>
          </div>
          {preview ? (
            <div className="rounded-lg border border-[var(--lab-line)] p-4 sm:p-6">
              {paper.trim() ? <PaperContent markdown={paper} /> : <p className="dm-body">Add Markdown to preview the paper.</p>}
            </div>
          ) : (
            <Textarea
              id={id}
              rows={16}
              value={paper}
              placeholder={"## Abstract\n\n## 1. Introduction\n\n## 2. Methods\n\n## 3. Results\n\n## 4. Limitations\n\n## 5. Conclusion"}
              onChange={(event) => onChange(writePaper(event.target.value))}
              className="min-h-96 font-mono text-sm leading-6"
            />
          )}
        </>
      ) : (
        <Suspense fallback={<Skeleton className="h-72 w-full" />}>
          <RichEditor value={content} onChange={onChange} />
        </Suspense>
      )}
    </div>
  )
}
