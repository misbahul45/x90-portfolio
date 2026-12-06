import { useMemo, useState } from "react"
import { Check, ChevronsUpDown, Plus } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "#/components/ui/popover"
import { Button } from "#/components/ui/button"
import { Input } from "#/components/ui/input"
import { Skeleton } from "#/components/ui/skeleton"
import { adminInputClass } from "#/components/admin/styles"
import { useAdminCreateTag, useTags } from "#/hooks/useTags"
import { slugify } from "#/lib/slug"
import { cn } from "#/lib/utils"
import type { TagItem } from "#/hooks/useTags"

type TagMultiSelectProps = {
  value: string[]
  onChange: (next: string[]) => void
  emptyHint?: string
}

export function TagMultiSelect({ value, onChange, emptyHint }: TagMultiSelectProps) {
  const { data: tags, isPending, isError } = useTags()
  const createTag = useAdminCreateTag()
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState("")
  const [error, setError] = useState("")
  const name = filter.trim().replace(/^#/, "").trim()
  const slug = slugify(name)
  const canCreate = Boolean(tags && slug && !tags.some((tag) => tag.slug === slug || tag.name.toLowerCase() === name.toLowerCase()))
  const selected = useMemo(() => new Set(value), [value])
  const filtered = useMemo(() => {
    if (!tags) return []
    const needle = name.toLowerCase()
    if (!needle) return tags
    return tags.filter((tag) => tag.name.toLowerCase().includes(needle) || tag.slug.includes(needle))
  }, [tags, name])

  async function addTag(): Promise<void> {
    setError("")
    try {
      const created = await createTag.mutateAsync({ name, slug })
      onChange([...value, created.id])
      setFilter("")
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Tag could not be created.")
    }
  }

  function toggle(tag: TagItem) {
    const next = new Set(selected)
    if (next.has(tag.id)) next.delete(tag.id)
    else next.add(tag.id)
    onChange(Array.from(next))
  }

  const triggerLabel = value.length === 0
    ? (emptyHint ?? "Select tags…")
    : `${value.length} tag${value.length === 1 ? "" : "s"} selected`

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-10 w-full justify-between rounded-xl border-[var(--lab-line)] bg-transparent text-[15px] font-normal text-[var(--lab-ink)] shadow-none hover:bg-[var(--lab-card)] hover:text-[var(--lab-ink)]"
        >
          <span className="truncate">{triggerLabel}</span>
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-60" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] rounded-xl border-[var(--lab-line)] p-0"
      >
        <div className="border-b border-[var(--lab-line)] p-2">
          <Input
            autoFocus
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value)
              setError("")
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault()
            }}
            aria-label="Find or create an article tag"
            placeholder="Find or create a tag"
            disabled={createTag.isPending}
            className={adminInputClass}
          />
        </div>
        <div className="max-h-64 overflow-y-auto p-1">
          {isPending && (
            <div className="space-y-1.5 p-2">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="h-7 w-full" />
              ))}
            </div>
          )}
          {isError && (
            <p className="px-2 py-3 text-sm text-destructive">Unable to load tags.</p>
          )}
          {!isPending && !isError && filtered.length === 0 && !canCreate && (
            <p className="px-2 py-3 text-sm text-[var(--lab-ink-soft)]">
              No tags match this filter.
            </p>
          )}
          {!isPending && !isError && filtered.map((tag) => {
            const active = selected.has(tag.id)
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={active}
                disabled={createTag.isPending}
                onClick={() => toggle(tag)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[15px] transition-colors hover:bg-[var(--lab-card)]",
                  active ? "text-[var(--lab-orange)]" : "text-[var(--lab-ink)]"
                )}
              >
                <span className="min-w-0 truncate">{tag.name}</span>
                <span className="flex items-center gap-2">
                  <span className="text-sm text-[var(--lab-ink-soft)]">#{tag.slug}</span>
                  {active && <Check className="size-4 text-[var(--lab-orange)]" aria-hidden />}
                </span>
              </button>
            )
          })}
          {canCreate ? (
            <Button type="button" variant="ghost" className="w-full justify-start" disabled={createTag.isPending} onClick={() => void addTag()}>
              <Plus aria-hidden />
              <span className="truncate">{createTag.isPending ? "Creating tag…" : `Create #${slug}`}</span>
            </Button>
          ) : null}
          {error ? <p role="alert" className="px-2 py-2 text-sm text-destructive">{error}</p> : null}
        </div>
        <div className="flex items-center justify-between border-t border-[var(--lab-line)] px-2 py-1.5">
          <span className="text-sm text-[var(--lab-ink-soft)]">{value.length} selected</span>
          {value.length > 0 && (
            <button
              type="button"
              disabled={createTag.isPending}
              onClick={() => onChange([])}
              className="text-sm text-[var(--lab-ink-soft)] transition-colors hover:text-[var(--lab-orange)]"
            >
              Clear
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function TagMultiSelectSkeleton() {
  return <Skeleton className="h-10 w-full rounded-xl" />
}
