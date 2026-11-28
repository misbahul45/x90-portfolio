import {
  createParticles,
  particleX,
  particleY,
  twinkle,
  type Particle,
} from "#/lib/background/particles"
import { edgeFade } from "#/lib/background/network"
import { FALLBACK_PALETTE, rgba, type FxPalette } from "#/lib/background/palette"
import type { LayerRenderer } from "#/lib/background/renderer"
import { TIER_SETTINGS, type BackgroundTier } from "#/lib/background/tier"

const EDGE_MARGIN = 48

export function createParticleRenderer(context: CanvasRenderingContext2D, tier: BackgroundTier): LayerRenderer {
  const settings = TIER_SETTINGS[tier]
  let width = 0
  let height = 0
  let palette: FxPalette = FALLBACK_PALETTE
  let particles: Particle[] = []

  const resize = (nextWidth: number, nextHeight: number): void => {
    width = nextWidth
    height = nextHeight
    particles = createParticles(settings.particles, "x90-particles")
  }

  const setPalette = (next: FxPalette): void => {
    palette = next
  }

  const frame = (time: number, _delta: number, scrollY: number): void => {
    if (width === 0 || height === 0) return
    context.clearRect(0, 0, width, height)
    for (const particle of particles) {
      const x = particleX(particle, time, width)
      const y = particleY(particle, time, scrollY, height)
      const fade = edgeFade(y, height, EDGE_MARGIN) * edgeFade(x, width, EDGE_MARGIN)
      if (fade <= 0.01) continue
      const alpha = (0.14 + 0.4 * particle.depth) * twinkle(particle, time) * fade
      context.fillStyle = rgba(particle.signal ? palette.pulse : palette.ink, alpha)
      context.beginPath()
      context.arc(x, y, particle.size, 0, Math.PI * 2)
      context.fill()
    }
  }

  return { resize, frame, setPalette }
}
