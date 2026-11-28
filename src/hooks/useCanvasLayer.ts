import { useEffect, useRef, type RefObject } from "react"
import { subscribeFrame } from "#/lib/background/clock"
import { readFxPalette } from "#/lib/background/palette"
import type { LayerRenderer } from "#/lib/background/renderer"
import { TIER_SETTINGS, type BackgroundTier } from "#/lib/background/tier"

type CanvasLayerOptions = {
  tier: BackgroundTier
  themeKey: string
  create: (context: CanvasRenderingContext2D, tier: BackgroundTier) => LayerRenderer
}

export function useCanvasLayer(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  { tier, themeKey, create }: CanvasLayerOptions,
): void {
  const rendererRef = useRef<LayerRenderer | null>(null)
  const paintStaticRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context) return

    const settings = TIER_SETTINGS[tier]
    const renderer = create(context, tier)
    rendererRef.current = renderer
    renderer.setPalette(readFxPalette())

    const resize = (): void => {
      const width = Math.max(1, Math.round(canvas.clientWidth))
      const height = Math.max(1, Math.round(canvas.clientHeight))
      const pixelRatio = Math.min(window.devicePixelRatio || 1, settings.pixelRatio)
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      renderer.resize(width, height)
      if (settings.fps === 0) renderer.frame(0, 0, window.scrollY)
    }

    resize()

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)

    let unsubscribe: (() => void) | null = null
    if (settings.fps > 0) {
      unsubscribe = subscribeFrame((time, delta) => renderer.frame(time, delta, window.scrollY), settings.fps)
    } else {
      paintStaticRef.current = () => renderer.frame(0, 0, window.scrollY)
    }

    return () => {
      observer.disconnect()
      unsubscribe?.()
      paintStaticRef.current = null
      rendererRef.current = null
    }
  }, [canvasRef, create, tier])

  useEffect(() => {
    rendererRef.current?.setPalette(readFxPalette())
    paintStaticRef.current?.()
  }, [themeKey, tier])
}
