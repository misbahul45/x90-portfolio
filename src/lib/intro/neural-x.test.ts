import { describe, expect, it } from "vitest"
import {
  LOOP_ANGLES,
  VIEW_HALF,
  buildNeuronCloud,
  lightningPath,
  loopPath,
  loopPoint,
  settleAmount,
  writeNeuronPositions,
} from "#/lib/intro/neural-x"

describe("loop geometry", () => {
  it("stays inside the view box and reaches all four corners of the X", () => {
    const ends = LOOP_ANGLES.flatMap((angle) => [loopPoint(0, angle), loopPoint(Math.PI, angle)])
    expect(new Set(ends.map(([x, y]) => `${Math.sign(x)},${Math.sign(y)}`)).size).toBe(4)
    for (const angle of LOOP_ANGLES) {
      for (let step = 0; step < 200; step += 1) {
        const [x, y] = loopPoint((step / 200) * Math.PI * 2, angle)
        expect(Math.max(Math.abs(x), Math.abs(y))).toBeLessThan(VIEW_HALF)
      }
    }
  })

  it("builds a closed path", () => {
    expect(loopPath(45)).toMatch(/^M.+Z$/)
  })
})

describe("neuron cloud", () => {
  const cloud = buildNeuronCloud(60, "test")

  it("is deterministic", () => {
    expect(buildNeuronCloud(60, "test").targets).toEqual(cloud.targets)
  })

  it("starts scattered and settles on the targets", () => {
    const out = new Float32Array(cloud.count * 3)
    writeNeuronPositions(cloud, 0, 0, out)
    expect(Math.hypot(out[0], out[1])).toBeGreaterThan(VIEW_HALF)
    writeNeuronPositions(cloud, 1, 0, out)
    expect(Math.abs(out[0] - cloud.targets[0])).toBeLessThanOrEqual(1)
    expect(Math.abs(out[1] - cloud.targets[1])).toBeLessThanOrEqual(1)
  })

  it("clamps the settle amount", () => {
    expect(settleAmount(0, 0.3)).toBe(0)
    expect(settleAmount(1, 0.3)).toBe(1)
  })
})

describe("lightning", () => {
  it("keeps both endpoints fixed", () => {
    const path = lightningPath([-10, -10], [10, 10], () => 0.9)
    expect(path.startsWith("M-10 -10 L")).toBe(true)
    expect(path.endsWith("L10 10")).toBe(true)
  })
})
