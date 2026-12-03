import { hashString, mulberry32 } from "#/lib/seeded-art"

export type Origin = { x: number; y: number }

export type ThemeNeuron = {
  x: number
  y: number
  distance: number
  parent: number
  spark: number
}

export const SWEEP_MS = 1650
export const FADE_MS = 520
export const SPROUT_SHARE = 0.16
export const SPROUT_REACH = 190
export const SOFT_EDGE = 150

const FLIP_BAND = 70
const APPEAR_BAND = 70
const TRAIL_HOLD = 200
const TRAIL_FADE = 260

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

export function coverRadius(origin: Origin, width: number, height: number): number {
  return Math.hypot(Math.max(origin.x, width - origin.x), Math.max(origin.y, height - origin.y))
}

export function frontAt(progress: number, radius: number): number {
  const local = clamp01((progress - SPROUT_SHARE) / (1 - SPROUT_SHARE))
  return (radius * (1 - Math.cos(Math.PI * local))) / 2
}

export function reachAt(progress: number, radius: number): number {
  return frontAt(progress, radius) + SPROUT_REACH * clamp01(progress / SPROUT_SHARE)
}

export function neuronLook(distance: number, front: number, reach: number): { alpha: number; flipped: number } {
  const appear = clamp01((reach - distance) / APPEAR_BAND)
  const trail = 1 - clamp01((front - distance - TRAIL_HOLD) / TRAIL_FADE)
  return { alpha: appear * trail, flipped: clamp01((front - distance) / FLIP_BAND + 0.5) }
}

export function buildThemeNeurons(origin: Origin, width: number, height: number, spacing: number): ThemeNeuron[] {
  const random = mulberry32(hashString("x90-theme-neurons"))
  const points: Array<{ x: number; y: number }> = [{ x: origin.x, y: origin.y }]
  for (let ring = 1; ring <= 3; ring += 1) {
    const count = ring * 6
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2 + random() * 0.5
      const radius = ring * 38 + (random() - 0.5) * 22
      points.push({ x: origin.x + Math.cos(angle) * radius, y: origin.y + Math.sin(angle) * radius })
    }
  }
  for (let y = spacing / 2; y < height + spacing / 2; y += spacing) {
    for (let x = spacing / 2; x < width + spacing / 2; x += spacing) {
      const point = { x: x + (random() - 0.5) * spacing * 0.8, y: y + (random() - 0.5) * spacing * 0.8 }
      if (Math.hypot(point.x - origin.x, point.y - origin.y) > 130) points.push(point)
    }
  }

  const sorted = points
    .map((point) => ({ ...point, distance: Math.hypot(point.x - origin.x, point.y - origin.y) }))
    .sort((a, b) => a.distance - b.distance)

  return sorted.map((point, index) => {
    let parent = -1
    let best = Number.POSITIVE_INFINITY
    for (let candidate = 0; candidate < index; candidate += 1) {
      const gap = Math.hypot(point.x - sorted[candidate].x, point.y - sorted[candidate].y)
      if (gap < best) {
        best = gap
        parent = candidate
      }
    }
    return { ...point, parent, spark: random() }
  })
}
