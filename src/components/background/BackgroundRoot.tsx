import { useEffect, useRef } from "react"
import { AmbientGlowLayer } from "#/components/background/AmbientGlowLayer"
import { BaseGradientLayer } from "#/components/background/BaseGradientLayer"
import { GridLayer } from "#/components/background/GridLayer"
import { NetworkLayer } from "#/components/background/NetworkLayer"
import { ParticleLayer } from "#/components/background/ParticleLayer"
import { SectionOverlayLayer } from "#/components/background/SectionOverlayLayer"
import { useBackgroundTier } from "#/hooks/useBackgroundTier"
import { useTheme } from "#/hooks/useTheme"
import { clamp } from "#/lib/background/network"

export function BackgroundRoot() {
  const rootRef = useRef<HTMLDivElement>(null)
  const tier = useBackgroundTier()
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    const root = rootRef.current
    if (!root || tier === "static") return

    let frame = 0
    const update = (): void => {
      frame = 0
      const scrollable = document.documentElement.scrollHeight - window.innerHeight
      const progress = scrollable > 0 ? clamp(window.scrollY / scrollable, 0, 1) : 0
      root.style.setProperty("--fx-p", progress.toFixed(4))
    }
    const schedule = (): void => {
      if (frame === 0) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule, { passive: true })
    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      if (frame !== 0) cancelAnimationFrame(frame)
    }
  }, [tier])

  return (
    <div ref={rootRef} aria-hidden className="fx-root">
      <BaseGradientLayer />
      <GridLayer />
      <AmbientGlowLayer />
      <NetworkLayer tier={tier} themeKey={resolvedTheme} />
      <ParticleLayer tier={tier} themeKey={resolvedTheme} />
      <SectionOverlayLayer />
    </div>
  )
}
