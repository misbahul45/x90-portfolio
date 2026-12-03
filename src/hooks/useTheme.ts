import { useCallback, useSyncExternalStore } from "react"
import {
  THEME_COLORS,
  THEME_STORAGE_KEY,
  parsePreference,
  resolveTheme,
  type ResolvedTheme,
  type ThemePreference,
} from "#/lib/theme"
import type { Origin } from "#/lib/theme-transition/neurons"
import { runThemeTransition } from "#/lib/theme-transition/run"

const DARK_QUERY = "(prefers-color-scheme: dark)"
const SERVER_SNAPSHOT = "system:light"

const listeners = new Set<() => void>()
let memoryPreference: ThemePreference | null = null

function readPreference(): ThemePreference {
  try {
    return parsePreference(window.localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return memoryPreference ?? "system"
  }
}

function persistPreference(preference: ThemePreference): void {
  memoryPreference = preference
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    return
  }
}

function systemPrefersDark(): boolean {
  return window.matchMedia(DARK_QUERY).matches
}

function appliedTheme(): ResolvedTheme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

function applyTheme(resolved: ResolvedTheme): void {
  const root = document.documentElement
  root.classList.add("theme-switching")
  root.classList.toggle("dark", resolved === "dark")
  root.style.colorScheme = resolved
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLORS[resolved])
  void document.body.offsetHeight
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("theme-switching")))
}

function notify(): void {
  listeners.forEach((listener) => listener())
}

function getSnapshot(): string {
  const preference = readPreference()
  return `${preference}:${resolveTheme(preference, systemPrefersDark())}`
}

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(DARK_QUERY)
  const onSystemChange = (): void => {
    applyTheme(resolveTheme(readPreference(), media.matches))
    onChange()
  }
  const onStorage = (event: StorageEvent): void => {
    if (event.key !== THEME_STORAGE_KEY) return
    applyTheme(resolveTheme(readPreference(), media.matches))
    onChange()
  }
  listeners.add(onChange)
  media.addEventListener("change", onSystemChange)
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(onChange)
    media.removeEventListener("change", onSystemChange)
    window.removeEventListener("storage", onStorage)
  }
}

export function useTheme(): {
  preference: ThemePreference
  resolvedTheme: ResolvedTheme
  setPreference: (preference: ThemePreference, origin?: Origin) => void
} {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT)
  const [preference, resolvedTheme] = snapshot.split(":") as [ThemePreference, ResolvedTheme]

  const setPreference = useCallback((next: ThemePreference, origin?: Origin): void => {
    const resolved = resolveTheme(next, systemPrefersDark())
    const commit = (): void => {
      persistPreference(next)
      applyTheme(resolved)
      notify()
    }
    if (origin && resolved !== appliedTheme()) runThemeTransition(origin, commit)
    else commit()
  }, [])

  return { preference, resolvedTheme, setPreference }
}
