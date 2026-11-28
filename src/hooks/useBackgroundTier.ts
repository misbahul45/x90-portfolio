import { useSyncExternalStore } from "react"
import { resolveBackgroundTier, type BackgroundTier } from "#/lib/background/tier"

const NARROW_QUERY = "(max-width: 767px)"
const REDUCED_QUERY = "(prefers-reduced-motion: reduce)"
const LOW_POWER_CORES = 4

function subscribe(onChange: () => void): () => void {
  const queries = [window.matchMedia(NARROW_QUERY), window.matchMedia(REDUCED_QUERY)]
  queries.forEach((query) => query.addEventListener("change", onChange))
  return () => queries.forEach((query) => query.removeEventListener("change", onChange))
}

function isLowPower(): boolean {
  const cores = navigator.hardwareConcurrency
  return typeof cores === "number" && cores > 0 && cores <= LOW_POWER_CORES
}

function getSnapshot(): BackgroundTier {
  return resolveBackgroundTier({
    reducedMotion: window.matchMedia(REDUCED_QUERY).matches,
    narrow: window.matchMedia(NARROW_QUERY).matches,
    lowPower: isLowPower(),
  })
}

export function useBackgroundTier(): BackgroundTier {
  return useSyncExternalStore(subscribe, getSnapshot, (): BackgroundTier => "full")
}
