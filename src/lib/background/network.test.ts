import { describe, expect, it } from "vitest"
import {
  advancePulse,
  buildLinks,
  clamp,
  createNodes,
  createPulse,
  edgeFade,
  linkStrength,
  nodeCountFor,
  parallaxFor,
  wrap,
  type Link,
} from "./network"

const constant = (value: number) => () => value

describe("wrap and clamp", () => {
  it("wraps negative and oversized values into range", () => {
    expect(wrap(-10, 100)).toBe(90)
    expect(wrap(250, 100)).toBe(50)
    expect(wrap(0, 100)).toBe(0)
    expect(wrap(5, 0)).toBe(0)
  })

  it("clamps to the bounds", () => {
    expect(clamp(5, 0, 1)).toBe(1)
    expect(clamp(-5, 0, 1)).toBe(0)
    expect(clamp(0.4, 0, 1)).toBe(0.4)
  })
})

describe("nodeCountFor", () => {
  it("scales with area and stays inside the allowed range", () => {
    expect(nodeCountFor(1440, 900, 24000)).toBe(54)
    expect(nodeCountFor(390, 844, 46000)).toBe(8)
    expect(nodeCountFor(5000, 3000, 10000)).toBe(72)
    expect(nodeCountFor(0, 900, 24000)).toBe(0)
  })
})

describe("createNodes", () => {
  it("is deterministic and keeps every field in range", () => {
    const first = createNodes(40, "net")
    const second = createNodes(40, "net")
    expect(first).toEqual(second)
    expect(createNodes(40, "other")).not.toEqual(first)
    for (const node of first) {
      expect(node.x).toBeGreaterThanOrEqual(0)
      expect(node.x).toBeLessThan(1)
      expect(node.y).toBeGreaterThanOrEqual(0)
      expect(node.y).toBeLessThan(1)
      expect(node.depth).toBeGreaterThanOrEqual(0.35)
      expect(node.depth).toBeLessThanOrEqual(1)
      expect(["dot", "hub", "ring"]).toContain(node.kind)
    }
  })
})

describe("edgeFade and linkStrength", () => {
  it("fades to zero at the edge and reaches one inside the margin", () => {
    expect(edgeFade(0, 1000, 80)).toBe(0)
    expect(edgeFade(40, 1000, 80)).toBe(0.5)
    expect(edgeFade(500, 1000, 80)).toBe(1)
    expect(edgeFade(1000, 1000, 80)).toBe(0)
  })

  it("weakens a link with distance and cuts it at the maximum", () => {
    expect(linkStrength(0, 100)).toBe(1)
    expect(linkStrength(50, 100)).toBeCloseTo(0.25)
    expect(linkStrength(100, 100)).toBe(0)
    expect(linkStrength(150, 100)).toBe(0)
  })
})

describe("parallaxFor", () => {
  it("moves nearer nodes faster than distant ones", () => {
    expect(parallaxFor(1)).toBeGreaterThan(parallaxFor(0.4))
    expect(parallaxFor(-1)).toBeCloseTo(0.03)
  })
})

describe("buildLinks", () => {
  const points = [
    { x: 0, y: 0 },
    { x: 60, y: 0 },
    { x: 400, y: 400 },
  ]

  it("links only nearby points and never repeats a pair", () => {
    const links = buildLinks(points, 100, 10)
    expect(links).toHaveLength(1)
    expect(links[0]).toMatchObject({ a: 0, b: 1 })
    expect(links[0].strength).toBeGreaterThan(0)
  })

  it("respects the link cap", () => {
    const dense = Array.from({ length: 10 }, (_, index) => ({ x: index, y: 0 }))
    expect(buildLinks(dense, 100, 5)).toHaveLength(5)
  })
})

describe("pulses", () => {
  const links: Link[] = [
    { a: 0, b: 1, strength: 1 },
    { a: 1, b: 2, strength: 1 },
    { a: 1, b: 3, strength: 1 },
  ]

  it("cannot start without links", () => {
    expect(createPulse([], constant(0.3))).toBeNull()
  })

  it("starts on an existing link", () => {
    const pulse = createPulse(links, constant(0.1))
    expect(pulse).not.toBeNull()
    const onLink = links.some(
      (link) =>
        (link.a === pulse?.from && link.b === pulse?.to) || (link.b === pulse?.from && link.a === pulse?.to),
    )
    expect(onLink).toBe(true)
  })

  it("advances along the current link before the end", () => {
    const next = advancePulse({ from: 0, to: 1, progress: 0, speed: 0.5, hops: 3 }, 1, links, constant(0))
    expect(next).toMatchObject({ from: 0, to: 1 })
    expect(next?.progress).toBeCloseTo(0.5)
  })

  it("hops to a neighbour other than the one it came from", () => {
    const next = advancePulse({ from: 0, to: 1, progress: 0.9, speed: 0.5, hops: 3 }, 1, links, constant(0))
    expect(next?.from).toBe(1)
    expect([2, 3]).toContain(next?.to)
    expect(next?.hops).toBe(2)
    expect(next?.progress).toBeCloseTo(0.4)
  })

  it("ends when the hops run out or the path dead-ends", () => {
    expect(advancePulse({ from: 0, to: 1, progress: 0.9, speed: 0.5, hops: 1 }, 1, links, constant(0))).toBeNull()
    expect(advancePulse({ from: 1, to: 2, progress: 0.9, speed: 0.5, hops: 3 }, 1, links, constant(0))).toBeNull()
  })
})
