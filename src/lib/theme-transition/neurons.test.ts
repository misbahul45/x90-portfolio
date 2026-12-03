import { describe, expect, it } from "vitest"
import {
  SPROUT_SHARE,
  buildThemeNeurons,
  coverRadius,
  frontAt,
  neuronLook,
  reachAt,
} from "#/lib/theme-transition/neurons"

describe("sweep", () => {
  it("covers the farthest corner from the toggle", () => {
    expect(coverRadius({ x: 100, y: 0 }, 100, 100)).toBeCloseTo(Math.hypot(100, 100))
  })

  it("sprouts neurons before the new theme starts to spread", () => {
    expect(frontAt(SPROUT_SHARE, 1000)).toBe(0)
    expect(reachAt(SPROUT_SHARE, 1000)).toBeGreaterThan(0)
    expect(frontAt(1, 1000)).toBe(1000)
  })

  it("keeps the old contrast ahead of the front and flips behind it", () => {
    expect(neuronLook(300, 100, 400)).toEqual({ alpha: 1, flipped: 0 })
    expect(neuronLook(100, 300, 500).flipped).toBe(1)
    expect(neuronLook(900, 100, 290).alpha).toBe(0)
  })
})

describe("neuron tree", () => {
  const neurons = buildThemeNeurons({ x: 1100, y: 30 }, 1280, 760, 90)

  it("is rooted at the toggle", () => {
    expect(neurons[0]).toMatchObject({ x: 1100, y: 30, distance: 0, parent: -1 })
  })

  it("only connects outward from neurons closer to the toggle", () => {
    for (let index = 1; index < neurons.length; index += 1) {
      expect(neurons[index].parent).toBeGreaterThanOrEqual(0)
      expect(neurons[index].parent).toBeLessThan(index)
    }
  })
})
