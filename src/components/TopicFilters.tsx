import { FilterTabs } from "#/components/deepmind/FilterTabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#/components/ui/select"
import { usePublicTopics } from "#/hooks/usePublicTopics"

export function TopicFilters({
  section,
  category,
  onCategoryChange,
  tag,
  onTagChange,
}: {
  section: "research" | "projects"
  category?: string
  onCategoryChange: (value: string | undefined) => void
  tag?: string
  onTagChange?: (value: string | undefined) => void
}) {
  const { data, isError } = usePublicTopics()
  const categories = (data?.categories ?? []).filter((entry) => entry[section] > 0 || entry.slug === category)
  const options = [
    { value: "", label: "All topics" },
    ...categories.map((entry) => ({ value: entry.slug, label: entry.name, count: entry[section] })),
  ]
  if (category && !categories.some((entry) => entry.slug === category)) {
    options.push({ value: category, label: category })
  }
  const tags = data?.tags ?? []

  return (
    <div className="min-w-0 space-y-3">
      <FilterTabs
        label={`Filter ${section} by category`}
        options={options}
        value={category ?? ""}
        onChange={(value) => onCategoryChange(value || undefined)}
      />
      {onTagChange && (tags.length > 0 || tag) ? (
        <Select value={tag ?? "__all__"} onValueChange={(value) => onTagChange(value === "__all__" ? undefined : value)}>
          <SelectTrigger aria-label="Filter research by tag" className="w-fit max-w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All tags</SelectItem>
            {tag && !tags.some((entry) => entry.slug === tag) ? <SelectItem value={tag}>#{tag}</SelectItem> : null}
            {tags.map((entry) => (
              <SelectItem key={entry.slug} value={entry.slug}>
                #{entry.name} <span className="text-muted-foreground">({entry.count})</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
      {isError ? <p className="text-sm text-[var(--lab-ink-soft)]">Topics could not be loaded.</p> : null}
    </div>
  )
}
