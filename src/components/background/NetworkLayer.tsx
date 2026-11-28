import { useRef } from "react"
import { useCanvasLayer } from "#/hooks/useCanvasLayer"
import { createNetworkRenderer } from "#/lib/background/network-renderer"
import type { BackgroundTier } from "#/lib/background/tier"

type NetworkLayerProps = {
  tier: BackgroundTier
  themeKey: string
}

export function NetworkLayer({ tier, themeKey }: NetworkLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useCanvasLayer(canvasRef, { tier, themeKey, create: createNetworkRenderer })
  return <canvas ref={canvasRef} className="fx-canvas fx-network" />
}
