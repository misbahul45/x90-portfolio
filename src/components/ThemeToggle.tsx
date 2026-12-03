import { useRef } from "react"
import { Monitor, Moon, Sun } from "lucide-react"
import { Button } from "#/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu"
import { useTheme } from "#/hooks/useTheme"
import { parsePreference } from "#/lib/theme"
import type { ThemePreference } from "#/lib/theme"
import { cn } from "#/lib/utils"

const OPTIONS = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
] as const

export function ThemeToggle({ className }: { className?: string }) {
  const { preference, setPreference } = useTheme()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const pendingRef = useRef<ThemePreference | null>(null)

  const applyPending = (): void => {
    const next = pendingRef.current
    const bounds = triggerRef.current?.getBoundingClientRect()
    pendingRef.current = null
    if (!next) return
    setPreference(next, bounds ? { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 } : undefined)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={triggerRef}
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Change theme"
          className={cn(
            "size-10 rounded-full text-[var(--lab-ink-soft)] hover:bg-transparent hover:text-[var(--lab-orange)]",
            className,
          )}
        >
          <Sun className="dark:hidden" aria-hidden />
          <Moon className="hidden dark:block" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-36" onCloseAutoFocus={applyPending}>
        <DropdownMenuRadioGroup
          value={preference}
          onValueChange={(value) => {
            pendingRef.current = parsePreference(value)
          }}
        >
          {OPTIONS.map(({ value, label, Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon aria-hidden />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
