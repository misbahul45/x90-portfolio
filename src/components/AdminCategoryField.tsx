import { useId } from "react"
import { adminSelectTriggerClass } from "#/components/admin/styles"
import { Label } from "#/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "#/components/ui/select"
import { useCategories } from "#/hooks/useCategories"

export function AdminCategoryField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId()
  const { data, isPending, isError } = useCategories()

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>Category</Label>
      <Select value={value || "__none__"} onValueChange={(next) => onChange(next === "__none__" ? "" : next)}>
        <SelectTrigger id={id} className={adminSelectTriggerClass} disabled={isPending || isError}>
          <SelectValue placeholder="Choose a category" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__none__">No category</SelectItem>
          {(data ?? []).map((category) => (
            <SelectItem key={category.id} value={category.id} textValue={category.name}>
              {category.name} <span className="text-muted-foreground">#{category.slug}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isError ? <p className="text-sm text-destructive">Categories could not be loaded.</p> : null}
    </div>
  )
}
