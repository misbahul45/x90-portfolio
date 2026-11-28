import { describe, expect, it } from "vitest"
import { resolveBackgroundTier, TIER_SETTINGS } from "./tier"

describe("resolveBackgroundTier", () => {
  it("prefers the static tier whenever motion is reduced", () => {
    expect(resolveBackgroundTier({ reducedMotion: true, narrow: false, lowPower: false })).toBe("static")
    expect(resolveBackgroundTier({ reducedMotion: true, narrow: true, lowPower: true })).toBe("static")
  })

  it("uses the lite tier on narrow or low power devices", () => {
    expect(resolveBackgroundTier({ reducedMotion: false, narrow: true, lowPower: false })).toBe("lite")
    expect(resolveBackgroundTier({ reducedMotion: false, narrow: false, lowPower: true })).toBe("lite")
  })

  it("uses the full tier otherwise", () => {
    expect(resolveBackgroundTier({ reducedMotion: false, narrow: false, lowPower: false })).toBe("full")
  })
})

describe("TIER_SETTINGS", () => {
  it("scales the lite tier down from the full tier", () => {
    expect(TIER_SETTINGS.lite.particles).toBeLessThan(TIER_SETTINGS.full.particles)
    expect(TIER_SETTINGS.lite.pulses).toBeLessThan(TIER_SETTINGS.full.pulses)
    expect(TIER_SETTINGS.lite.areaPerNode).toBeGreaterThan(TIER_SETTINGS.full.areaPerNode)
    expect(TIER_SETTINGS.static.pulses).toBe(0)
    expect(TIER_SETTINGS.static.fps).toBe(0)
  })
})
