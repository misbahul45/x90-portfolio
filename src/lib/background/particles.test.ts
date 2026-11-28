import { describe, expect, it } from "vitest"
import { createParticles, particleX, particleY, twinkle } from "./particles"

describe("createParticles", () => {
  it("is deterministic for a seed", () => {
    expect(createParticles(30, "dust")).toEqual(createParticles(30, "dust"))
    expect(createParticles(30, "dust")).not.toEqual(createParticles(30, "other"))
  })

  it("keeps depth, size and the requested count in range", () => {
    const particles = createParticles(50, "bounds")
    expect(particles).toHaveLength(50)
    for (const particle of particles) {
      expect(particle.depth).toBeGreaterThanOrEqual(0.2)
      expect(particle.depth).toBeLessThanOrEqual(1)
      expect(particle.size).toBeGreaterThan(0.6)
      expect(particle.size).toBeLessThan(1.95)
    }
  })
})

describe("particle motion", () => {
  const [particle] = createParticles(1, "motion")

  it("stays inside the canvas at any time and scroll offset", () => {
    for (const time of [0, 12.5, 4000]) {
      for (const scroll of [0, 900, 123456]) {
        const x = particleX(particle, time, 1440)
        const y = particleY(particle, time, scroll, 900)
        expect(x).toBeGreaterThanOrEqual(0)
        expect(x).toBeLessThan(1440)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThan(900)
      }
    }
  })

  it("rises over time and shifts with scroll", () => {
    expect(particleY(particle, 0, 0, 900)).not.toBe(particleY(particle, 20, 0, 900))
    expect(particleY(particle, 0, 0, 900)).not.toBe(particleY(particle, 0, 300, 900))
  })

  it("twinkles inside the unit interval", () => {
    for (const time of [0, 1, 7, 99]) {
      const value = twinkle(particle, time)
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThanOrEqual(1)
    }
  })
})
