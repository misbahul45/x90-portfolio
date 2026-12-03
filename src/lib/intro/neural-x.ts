import { hashString, mulberry32 } from "#/lib/seeded-art"

export type Point = readonly [number, number]

export const VIEW_HALF = 120
export const LOOP_ANGLES = [45, -45] as const

const LOOP_LENGTH = 132
const LOOP_WIDTH = 36
const PINCH = 0.4

export function loopPoint(t: number, angle: number): Point {
  const u = LOOP_LENGTH * Math.cos(t)
  const v = LOOP_WIDTH * Math.sin(t) * (PINCH + (1 - PINCH) * Math.cos(t) ** 2)
  const radians = (angle * Math.PI) / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  return [u * cos - v * sin, u * sin + v * cos]
}

function format(value: number): string {
  return (Math.round(value * 100) / 100).toString()
}

export function loopPath(angle: number, samples = 96): string {
  const commands = Array.from({ length: samples }, (_, index) => {
    const [x, y] = loopPoint((index / samples) * Math.PI * 2, angle)
    return `${index === 0 ? "M" : "L"}${format(x)} ${format(y)}`
  })
  return `${commands.join(" ")} Z`
}

export type NeuronCloud = {
  count: number
  targets: Float32Array
  origins: Float32Array
  delays: Float32Array
}

export function buildNeuronCloud(count: number, seed: string): NeuronCloud {
  const random = mulberry32(hashString(seed))
  const targets = new Float32Array(count * 3)
  const origins = new Float32Array(count * 3)
  const delays = new Float32Array(count)
  for (let index = 0; index < count; index += 1) {
    const angle = LOOP_ANGLES[index % LOOP_ANGLES.length]
    const [x, y] = loopPoint(random() * Math.PI * 2, angle)
    targets[index * 3] = x + (random() - 0.5) * 11
    targets[index * 3 + 1] = y + (random() - 0.5) * 11
    targets[index * 3 + 2] = (random() - 0.5) * 18
    const heading = random() * Math.PI * 2
    const radius = 130 + random() * 190
    origins[index * 3] = Math.cos(heading) * radius
    origins[index * 3 + 1] = Math.sin(heading) * radius
    origins[index * 3 + 2] = (random() - 0.5) * 120
    delays[index] = random() * 0.4
  }
  return { count, targets, origins, delays }
}

export function settleAmount(form: number, delay: number): number {
  const local = Math.min(1, Math.max(0, (form - delay) / (1 - delay)))
  return 1 - (1 - local) ** 3
}

export function writeNeuronPositions(cloud: NeuronCloud, form: number, time: number, out: Float32Array): void {
  for (let index = 0; index < cloud.count; index += 1) {
    const amount = settleAmount(form, cloud.delays[index])
    const rest = 1 - amount
    const swirl = rest * 1.6
    const cos = Math.cos(swirl)
    const sin = Math.sin(swirl)
    const originX = cloud.origins[index * 3]
    const originY = cloud.origins[index * 3 + 1]
    const fromX = originX * cos - originY * sin
    const fromY = originX * sin + originY * cos
    const jitter = 0.9 * amount
    out[index * 3] = fromX * rest + cloud.targets[index * 3] * amount + Math.sin(time * 9 + index) * jitter
    out[index * 3 + 1] =
      fromY * rest + cloud.targets[index * 3 + 1] * amount + Math.cos(time * 11 + index * 1.7) * jitter
    out[index * 3 + 2] = cloud.origins[index * 3 + 2] * rest + cloud.targets[index * 3 + 2] * amount
  }
}

export function lightningPath(from: Point, to: Point, random: () => number, segments = 9, spread = 16): string {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  const length = Math.hypot(dx, dy) || 1
  const normalX = -dy / length
  const normalY = dx / length
  const commands = Array.from({ length: segments + 1 }, (_, index) => {
    const along = index / segments
    const edge = index === 0 || index === segments
    const offset = edge ? 0 : (random() - 0.5) * 2 * spread * Math.sin(along * Math.PI)
    const x = from[0] + dx * along + normalX * offset
    const y = from[1] + dy * along + normalY * offset
    return `${index === 0 ? "M" : "L"}${format(x)} ${format(y)}`
  })
  return commands.join(" ")
}
