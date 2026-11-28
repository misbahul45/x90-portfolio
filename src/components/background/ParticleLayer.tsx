import { useRef } from "react"
import { useCanvasLayer } from "#/hooks/useCanvasLayer"
import { createParticleRenderer } from "#/lib/background/particle-renderer"
import type { BackgroundTier } from "#/lib/background/tier"

type ParticleLayerProps = {
  tier: BackgroundTier
  themeKey: string
}

export function ParticleLayer({ tier, themeKey }: ParticleLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useCanvasLayer(canvasRef, { tier, themeKey, create: createParticleRenderer })
  return <canvas ref={canvasRef} className="fx-canvas" />
}
