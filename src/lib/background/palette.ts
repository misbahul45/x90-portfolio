export type FxPalette = {
  ink: string
  glow: string
  accent: string
  pulse: string
}

const FALLBACK_PALETTE: FxPalette = {
  ink: "156, 182, 220",
  glow: "54, 116, 236",
  accent: "246, 90, 11",
  pulse: "128, 178, 255",
}

export function parseChannels(raw: string, fallback: string): string {
  const parts = raw
    .trim()
    .split(/[\s,]+/)
    .filter((part) => part.length > 0)
    .map(Number)
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part) || part < 0 || part > 255)) {
    return fallback
  }
  return parts.join(", ")
}

export function rgba(channels: string, alpha: number): string {
  return `rgba(${channels}, ${Math.min(1, Math.max(0, alpha)).toFixed(3)})`
}

export function readFxPalette(root: HTMLElement = document.documentElement): FxPalette {
  const styles = getComputedStyle(root)
  const read = (name: string, fallback: string): string =>
    parseChannels(styles.getPropertyValue(name), fallback)
  return {
    ink: read("--lab-fx-ink", FALLBACK_PALETTE.ink),
    glow: read("--lab-fx-glow", FALLBACK_PALETTE.glow),
    accent: read("--lab-fx-accent", FALLBACK_PALETTE.accent),
    pulse: read("--lab-fx-pulse", FALLBACK_PALETTE.pulse),
  }
}

export { FALLBACK_PALETTE }
