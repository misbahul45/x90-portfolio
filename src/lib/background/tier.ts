export type BackgroundTier = "full" | "lite" | "static"

export type TierSignals = {
  reducedMotion: boolean
  narrow: boolean
  lowPower: boolean
}

export type TierSettings = {
  fps: number
  pixelRatio: number
  areaPerNode: number
  particles: number
  pulses: number
}

export const TIER_SETTINGS: Record<BackgroundTier, TierSettings> = {
  full: { fps: 30, pixelRatio: 1.5, areaPerNode: 24000, particles: 46, pulses: 5 },
  lite: { fps: 24, pixelRatio: 1, areaPerNode: 46000, particles: 16, pulses: 2 },
  static: { fps: 0, pixelRatio: 1.5, areaPerNode: 30000, particles: 30, pulses: 0 },
}

export function resolveBackgroundTier(signals: TierSignals): BackgroundTier {
  if (signals.reducedMotion) return "static"
  if (signals.narrow || signals.lowPower) return "lite"
  return "full"
}
