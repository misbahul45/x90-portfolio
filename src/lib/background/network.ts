import { hashString, mulberry32 } from "#/lib/seeded-art"

export type NodeKind = "dot" | "hub" | "ring"

export type NetworkNode = {
  x: number
  y: number
  vx: number
  vy: number
  depth: number
  phase: number
  kind: NodeKind
}

export type Point = { x: number; y: number }

export type Link = { a: number; b: number; strength: number }

export type Pulse = {
  from: number
  to: number
  progress: number
  speed: number
  hops: number
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function wrap(value: number, size: number): number {
  if (size <= 0) return 0
  return ((value % size) + size) % size
}

export function parallaxFor(depth: number): number {
  return 0.03 + clamp(depth, 0, 1) * 0.17
}

export function nodeCountFor(width: number, height: number, areaPerNode: number): number {
  if (width <= 0 || height <= 0) return 0
  return clamp(Math.round((width * height) / areaPerNode), 8, 72)
}

export function edgeFade(position: number, size: number, margin: number): number {
  if (margin <= 0) return 1
  const distance = Math.min(position, size - position)
  return clamp(distance / margin, 0, 1)
}

export function linkStrength(distance: number, maxDistance: number): number {
  if (maxDistance <= 0 || distance >= maxDistance) return 0
  const remaining = 1 - distance / maxDistance
  return remaining * remaining
}

export function createNodes(count: number, seed: string): NetworkNode[] {
  const random = mulberry32(hashString(seed))
  const nodes: NetworkNode[] = []
  for (let index = 0; index < count; index += 1) {
    const depth = 0.35 + random() * 0.65
    const roll = random()
    const kind: NodeKind = roll > 0.93 ? "ring" : roll > 0.8 ? "hub" : "dot"
    const angle = random() * Math.PI * 2
    const speed = (2 + random() * 5) * depth
    nodes.push({
      x: random(),
      y: random(),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      depth,
      phase: random() * Math.PI * 2,
      kind,
    })
  }
  return nodes
}

export function buildLinks(points: ReadonlyArray<Point>, maxDistance: number, maxLinks: number): Link[] {
  const links: Link[] = []
  for (let first = 0; first < points.length && links.length < maxLinks; first += 1) {
    for (let second = first + 1; second < points.length && links.length < maxLinks; second += 1) {
      const distance = Math.hypot(points[first].x - points[second].x, points[first].y - points[second].y)
      const strength = linkStrength(distance, maxDistance)
      if (strength > 0) links.push({ a: first, b: second, strength })
    }
  }
  return links
}

function neighborsOf(links: ReadonlyArray<Link>, node: number): number[] {
  const result: number[] = []
  for (const link of links) {
    if (link.a === node) result.push(link.b)
    else if (link.b === node) result.push(link.a)
  }
  return result
}

export function createPulse(links: ReadonlyArray<Link>, random: () => number): Pulse | null {
  if (links.length === 0) return null
  const link = links[Math.floor(random() * links.length)]
  const forward = random() > 0.5
  return {
    from: forward ? link.a : link.b,
    to: forward ? link.b : link.a,
    progress: 0,
    speed: 0.22 + random() * 0.35,
    hops: 2 + Math.floor(random() * 4),
  }
}

export function advancePulse(
  pulse: Pulse,
  deltaSeconds: number,
  links: ReadonlyArray<Link>,
  random: () => number,
): Pulse | null {
  const progress = pulse.progress + pulse.speed * deltaSeconds
  if (progress < 1) return { ...pulse, progress }
  const hops = pulse.hops - 1
  if (hops <= 0) return null
  const options = neighborsOf(links, pulse.to).filter((node) => node !== pulse.from)
  if (options.length === 0) return null
  const next = options[Math.floor(random() * options.length)]
  return { from: pulse.to, to: next, progress: progress - 1, speed: pulse.speed, hops }
}
