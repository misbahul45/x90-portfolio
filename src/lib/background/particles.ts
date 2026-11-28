import { hashString, mulberry32 } from "#/lib/seeded-art"
import { clamp, parallaxFor, wrap } from "#/lib/background/network"

export type Particle = {
  x: number
  y: number
  depth: number
  size: number
  rise: number
  sway: number
  phase: number
  signal: boolean
}

export function createParticles(count: number, seed: string): Particle[] {
  const random = mulberry32(hashString(seed))
  const particles: Particle[] = []
  for (let index = 0; index < count; index += 1) {
    const depth = 0.2 + random() * 0.8
    particles.push({
      x: random(),
      y: random(),
      depth,
      size: 0.6 + depth * 1.3,
      rise: 2 + random() * 5 * depth,
      sway: 4 + random() * 10,
      phase: random() * Math.PI * 2,
      signal: random() > 0.88,
    })
  }
  return particles
}

export function particleX(particle: Particle, time: number, width: number): number {
  return wrap(particle.x * width + Math.sin(time * 0.15 + particle.phase) * particle.sway, width)
}

export function particleY(particle: Particle, time: number, scrollY: number, height: number): number {
  return wrap(particle.y * height - time * particle.rise - scrollY * parallaxFor(particle.depth), height)
}

export function twinkle(particle: Particle, time: number): number {
  return clamp(0.55 + 0.45 * Math.sin(time * 0.8 + particle.phase * 3), 0, 1)
}
