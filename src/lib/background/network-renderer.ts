import { hashString, mulberry32 } from "#/lib/seeded-art"
import {
  advancePulse,
  buildLinks,
  createNodes,
  createPulse,
  edgeFade,
  nodeCountFor,
  parallaxFor,
  wrap,
  type Link,
  type NetworkNode,
  type Point,
  type Pulse,
} from "#/lib/background/network"
import { FALLBACK_PALETTE, rgba, type FxPalette } from "#/lib/background/palette"
import type { LayerRenderer } from "#/lib/background/renderer"
import { TIER_SETTINGS, type BackgroundTier } from "#/lib/background/tier"

const EDGE_MARGIN = 72
const SPRITE_SIZE = 32
const HEX_SIDES = 6

function buildSprite(channels: string): HTMLCanvasElement {
  const sprite = document.createElement("canvas")
  sprite.width = SPRITE_SIZE
  sprite.height = SPRITE_SIZE
  const context = sprite.getContext("2d")
  if (context) {
    const half = SPRITE_SIZE / 2
    const gradient = context.createRadialGradient(half, half, 0, half, half, half)
    gradient.addColorStop(0, rgba(channels, 1))
    gradient.addColorStop(0.35, rgba(channels, 0.45))
    gradient.addColorStop(1, rgba(channels, 0))
    context.fillStyle = gradient
    context.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE)
  }
  return sprite
}

function traceHexagon(context: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  context.beginPath()
  for (let side = 0; side < HEX_SIDES; side += 1) {
    const angle = (Math.PI / 3) * side + Math.PI / 6
    const px = x + Math.cos(angle) * radius
    const py = y + Math.sin(angle) * radius
    if (side === 0) context.moveTo(px, py)
    else context.lineTo(px, py)
  }
  context.closePath()
}

export function createNetworkRenderer(context: CanvasRenderingContext2D, tier: BackgroundTier): LayerRenderer {
  const settings = TIER_SETTINGS[tier]
  const random = mulberry32(hashString("x90-network-runtime"))
  let width = 0
  let height = 0
  let palette: FxPalette = FALLBACK_PALETTE
  let sprite = buildSprite(palette.pulse)
  let nodes: NetworkNode[] = []
  let points: Point[] = []
  let pulses: Pulse[] = []
  let maxDistance = 200

  const resize = (nextWidth: number, nextHeight: number): void => {
    width = nextWidth
    height = nextHeight
    const count = nodeCountFor(width, height, settings.areaPerNode)
    nodes = createNodes(count, "x90-network")
    points = nodes.map(() => ({ x: 0, y: 0 }))
    pulses = []
    maxDistance = count > 0 ? Math.sqrt((width * height) / count) * 1.55 : 200
  }

  const setPalette = (next: FxPalette): void => {
    palette = next
    sprite = buildSprite(palette.pulse)
  }

  const frame = (time: number, delta: number, scrollY: number): void => {
    if (width === 0 || height === 0) return
    context.clearRect(0, 0, width, height)

    const fades: number[] = []
    for (let index = 0; index < nodes.length; index += 1) {
      const node = nodes[index]
      const x = wrap(node.x * width + node.vx * time, width)
      const y = wrap(node.y * height + node.vy * time - scrollY * parallaxFor(node.depth), height)
      points[index].x = x
      points[index].y = y
      fades.push(edgeFade(x, width, EDGE_MARGIN) * edgeFade(y, height, EDGE_MARGIN))
    }

    const links: Link[] = buildLinks(points, maxDistance, nodes.length * 3)

    context.lineWidth = 1
    for (const link of links) {
      const fade = fades[link.a] * fades[link.b]
      if (fade <= 0.01) continue
      const depth = (nodes[link.a].depth + nodes[link.b].depth) / 2
      context.strokeStyle = rgba(palette.ink, 0.26 * link.strength * fade * depth)
      context.beginPath()
      context.moveTo(points[link.a].x, points[link.a].y)
      context.lineTo(points[link.b].x, points[link.b].y)
      context.stroke()
    }

    for (let index = 0; index < nodes.length; index += 1) {
      const node = nodes[index]
      const fade = fades[index]
      if (fade <= 0.01) continue
      const breathe = 0.78 + 0.22 * Math.sin(time * 0.7 + node.phase)
      const alpha = (0.3 + 0.4 * node.depth) * fade * breathe
      const { x, y } = points[index]
      context.fillStyle = rgba(palette.ink, alpha)
      context.beginPath()
      context.arc(x, y, 1 + 1.4 * node.depth, 0, Math.PI * 2)
      context.fill()
      if (node.kind === "hub") {
        context.strokeStyle = rgba(palette.ink, 0.2 * fade * breathe)
        context.beginPath()
        context.arc(x, y, 6.5 * node.depth + 2, 0, Math.PI * 2)
        context.stroke()
      } else if (node.kind === "ring") {
        context.strokeStyle = rgba(palette.ink, 0.2 * fade * breathe)
        traceHexagon(context, x, y, 9 * node.depth + 3)
        context.stroke()
      }
    }

    if (settings.pulses === 0 || delta === 0) return

    if (pulses.length < settings.pulses && random() < delta * 0.6) {
      const spawned = createPulse(links, random)
      if (spawned) pulses.push(spawned)
    }

    const survivors: Pulse[] = []
    for (const pulse of pulses) {
      const next = advancePulse(pulse, delta, links, random)
      if (!next) continue
      const from = points[next.from]
      const to = points[next.to]
      if (!from || !to || Math.hypot(from.x - to.x, from.y - to.y) > maxDistance * 1.6) continue
      survivors.push(next)
      const fade = Math.min(fades[next.from], fades[next.to])
      const headX = from.x + (to.x - from.x) * next.progress
      const headY = from.y + (to.y - from.y) * next.progress
      const tail = Math.max(0, next.progress - 0.28)
      const tailX = from.x + (to.x - from.x) * tail
      const tailY = from.y + (to.y - from.y) * tail
      const gradient = context.createLinearGradient(tailX, tailY, headX, headY)
      gradient.addColorStop(0, rgba(palette.pulse, 0))
      gradient.addColorStop(1, rgba(palette.pulse, 0.75 * fade))
      context.strokeStyle = gradient
      context.lineWidth = 1.2
      context.beginPath()
      context.moveTo(tailX, tailY)
      context.lineTo(headX, headY)
      context.stroke()
      context.globalAlpha = 0.9 * fade
      context.drawImage(sprite, headX - 7, headY - 7, 14, 14)
      context.globalAlpha = 1
    }
    pulses = survivors
  }

  return { resize, frame, setPalette }
}
