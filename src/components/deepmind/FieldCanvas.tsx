import { useEffect, useRef } from "react"
import { useBackgroundTier } from "#/hooks/useBackgroundTier"
import { useTheme } from "#/hooks/useTheme"
import { readFxPalette } from "#/lib/background/palette"
import type { BackgroundTier } from "#/lib/background/tier"
import {
  buildAdjacency,
  buildFieldEdges,
  generateFieldPositions,
  nextPulseNode,
  pickAccentIndices,
  scrollFade,
  writeDepthAlpha,
} from "#/lib/field-geometry"
import { gsap, prefersReducedMotion, registerGsap, ScrollTrigger } from "#/lib/gsap"
import { hashString, mulberry32 } from "#/lib/seeded-art"
import { cn } from "#/lib/utils"

type FieldCanvasProps = {
  seed: string
  className?: string
  scrollLinked?: boolean
}

type FieldPreset = {
  points: number
  linkDistance: number
  maxEdges: number
  pulses: number
  pixelRatio: number
}

const FIELD_PRESETS: Record<BackgroundTier, FieldPreset> = {
  full: { points: 380, linkDistance: 0.3, maxEdges: 1400, pulses: 14, pixelRatio: 2 },
  lite: { points: 210, linkDistance: 0.39, maxEdges: 600, pulses: 6, pixelRatio: 1.5 },
  static: { points: 380, linkDistance: 0.3, maxEdges: 1400, pulses: 0, pixelRatio: 2 },
}

const FIELD_RADIUS = 1.25
const SHELL_OUTER = FIELD_RADIUS * 1.1
const DARK_LINE_OPACITY = 0.5
const LIGHT_LINE_OPACITY = 0.6
const CAMERA_DISTANCE = 6.2

export function FieldCanvas({ seed, className, scrollLinked = true }: FieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const refreshPaletteRef = useRef<(() => void) | null>(null)
  const { resolvedTheme } = useTheme()
  const tier = useBackgroundTier()

  useEffect(() => {
    refreshPaletteRef.current?.()
  }, [resolvedTheme])

  useEffect(() => {
    let disposed = false
    let teardown: () => void = () => undefined

    const start = async (): Promise<void> => {
      const canvas = canvasRef.current
      const host = canvas?.parentElement
      if (!canvas || !host) return
      const THREE = await import("three")
      if (disposed) return

      let renderer: InstanceType<typeof THREE.WebGLRenderer>
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" })
      } catch {
        return
      }

      registerGsap()
      const preset = FIELD_PRESETS[tier]
      const reduced = prefersReducedMotion() || tier === "static"
      const isDark = (): boolean => document.documentElement.classList.contains("dark")
      const toColor = (channels: string): InstanceType<typeof THREE.Color> =>
        new THREE.Color(`rgb(${channels})`)

      const palette = readFxPalette()
      const ink = toColor(palette.ink)
      const accent = toColor(palette.accent)
      const pulseColor = toColor(palette.pulse)
      let lineOpacity = isDark() ? DARK_LINE_OPACITY : LIGHT_LINE_OPACITY

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 30)
      camera.position.z = CAMERA_DISTANCE
      const group = new THREE.Group()
      scene.add(group)

      const positions = generateFieldPositions(preset.points, seed, FIELD_RADIUS)
      const edges = buildFieldEdges(positions, preset.linkDistance, preset.maxEdges)
      const adjacency = buildAdjacency(edges, preset.points)
      const accentIndices = pickAccentIndices(
        preset.points,
        Math.max(3, Math.round(preset.points / 70)),
        seed,
      )

      const spriteCanvas = document.createElement("canvas")
      spriteCanvas.width = 64
      spriteCanvas.height = 64
      const spriteContext = spriteCanvas.getContext("2d")
      if (spriteContext) {
        const gradient = spriteContext.createRadialGradient(32, 32, 0, 32, 32, 32)
        gradient.addColorStop(0, "rgba(255,255,255,1)")
        gradient.addColorStop(0.4, "rgba(255,255,255,0.85)")
        gradient.addColorStop(1, "rgba(255,255,255,0)")
        spriteContext.fillStyle = gradient
        spriteContext.fillRect(0, 0, 64, 64)
      }
      const sprite = new THREE.CanvasTexture(spriteCanvas)

      const pointColors = new Float32Array(preset.points * 4).fill(1)
      const pointColorAttribute = new THREE.BufferAttribute(pointColors, 4)
      pointColorAttribute.setUsage(THREE.DynamicDrawUsage)

      const pointGeometry = new THREE.BufferGeometry()
      pointGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3))
      pointGeometry.setAttribute("color", pointColorAttribute)
      const pointMaterial = new THREE.PointsMaterial({
        color: ink,
        size: 0.06,
        map: sprite,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        sizeAttenuation: true,
      })
      group.add(new THREE.Points(pointGeometry, pointMaterial))

      const lineGeometry = new THREE.BufferGeometry()
      lineGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3))
      lineGeometry.setAttribute("color", pointColorAttribute)
      lineGeometry.setIndex(new THREE.BufferAttribute(edges, 1))
      const lineMaterial = new THREE.LineBasicMaterial({
        color: ink,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
      group.add(new THREE.LineSegments(lineGeometry, lineMaterial))

      const accentPositions = new Float32Array(accentIndices.length * 3)
      accentIndices.forEach((pointIndex, slot) => {
        accentPositions[slot * 3] = positions[pointIndex * 3]
        accentPositions[slot * 3 + 1] = positions[pointIndex * 3 + 1]
        accentPositions[slot * 3 + 2] = positions[pointIndex * 3 + 2]
      })
      const accentColors = new Float32Array(accentIndices.length * 4).fill(1)
      const accentColorAttribute = new THREE.BufferAttribute(accentColors, 4)
      accentColorAttribute.setUsage(THREE.DynamicDrawUsage)
      const accentGeometry = new THREE.BufferGeometry()
      accentGeometry.setAttribute("position", new THREE.BufferAttribute(accentPositions, 3))
      accentGeometry.setAttribute("color", accentColorAttribute)
      const accentMaterial = new THREE.PointsMaterial({
        color: accent,
        size: 0.1,
        map: sprite,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        sizeAttenuation: true,
      })
      group.add(new THREE.Points(accentGeometry, accentMaterial))

      const pulseRandom = mulberry32(hashString(`${seed}:pulse`))
      const pulseCount = adjacency.some((neighbors) => neighbors.length > 0) ? preset.pulses : 0
      const pulseFrom = new Int32Array(pulseCount)
      const pulseTo = new Int32Array(pulseCount)
      const pulseProgress = new Float32Array(pulseCount)
      const pulseSpeed = new Float32Array(pulseCount)
      const pulsePositions = new Float32Array(pulseCount * 3)
      const pulseColors = new Float32Array(pulseCount * 4).fill(1)
      const pulseColorAttribute = new THREE.BufferAttribute(pulseColors, 4)
      pulseColorAttribute.setUsage(THREE.DynamicDrawUsage)
      const pulsePositionAttribute = new THREE.BufferAttribute(pulsePositions, 3)
      pulsePositionAttribute.setUsage(THREE.DynamicDrawUsage)

      const seedPulse = (slot: number): void => {
        let from = Math.floor(pulseRandom() * preset.points)
        for (let attempt = 0; attempt < 24 && adjacency[from].length === 0; attempt += 1) {
          from = Math.floor(pulseRandom() * preset.points)
        }
        const to = nextPulseNode(adjacency, from, -1, pulseRandom) ?? from
        pulseFrom[slot] = from
        pulseTo[slot] = to
        pulseProgress[slot] = pulseRandom()
        pulseSpeed[slot] = 0.18 + pulseRandom() * 0.3
      }

      const placePulse = (slot: number): void => {
        const from = pulseFrom[slot]
        const to = pulseTo[slot]
        const amount = pulseProgress[slot]
        for (let axis = 0; axis < 3; axis += 1) {
          const start = positions[from * 3 + axis]
          pulsePositions[slot * 3 + axis] = start + (positions[to * 3 + axis] - start) * amount
        }
      }

      for (let slot = 0; slot < pulseCount; slot += 1) {
        seedPulse(slot)
        placePulse(slot)
      }

      const pulseGeometry = new THREE.BufferGeometry()
      pulseGeometry.setAttribute("position", pulsePositionAttribute)
      pulseGeometry.setAttribute("color", pulseColorAttribute)
      const pulseMaterial = new THREE.PointsMaterial({
        color: pulseColor,
        size: 0.11,
        map: sprite,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        sizeAttenuation: true,
        blending: isDark() ? THREE.AdditiveBlending : THREE.NormalBlending,
      })
      if (pulseCount > 0) group.add(new THREE.Points(pulseGeometry, pulseMaterial))

      const state = { intro: reduced ? 1 : 0, scroll: 0, tiltX: 0, tiltY: 0, visible: true, spin: 0 }
      const setTiltX = gsap.quickTo(state, "tiltX", { duration: 1.2, ease: "power3.out" })
      const setTiltY = gsap.quickTo(state, "tiltY", { duration: 1.2, ease: "power3.out" })

      const render = (): void => {
        if (!state.visible && !reduced) return
        const fade = scrollFade(state.scroll)
        const reveal = state.intro * fade
        group.rotation.y = state.spin + state.tiltY * 0.35
        group.rotation.x = 0.18 + state.tiltX * 0.22 + state.scroll * 0.5
        group.scale.setScalar((0.78 + state.intro * 0.22) * (1 - state.scroll * 0.25))

        const rotationX = group.rotation.x
        const rotationY = group.rotation.y
        writeDepthAlpha(positions, pointColors, rotationX, rotationY, SHELL_OUTER)
        writeDepthAlpha(accentPositions, accentColors, rotationX, rotationY, SHELL_OUTER)
        pointColorAttribute.needsUpdate = true
        accentColorAttribute.needsUpdate = true
        if (pulseCount > 0) {
          writeDepthAlpha(pulsePositions, pulseColors, rotationX, rotationY, SHELL_OUTER)
          pulseColorAttribute.needsUpdate = true
          pulsePositionAttribute.needsUpdate = true
        }

        pointMaterial.opacity = 0.95 * reveal
        lineMaterial.opacity = lineOpacity * reveal
        accentMaterial.opacity = reveal
        pulseMaterial.opacity = reveal
        renderer.render(scene, camera)
      }

      refreshPaletteRef.current = (): void => {
        const next = readFxPalette()
        ink.set(`rgb(${next.ink})`)
        accent.set(`rgb(${next.accent})`)
        pulseColor.set(`rgb(${next.pulse})`)
        pointMaterial.color.copy(ink)
        lineMaterial.color.copy(ink)
        accentMaterial.color.copy(accent)
        pulseMaterial.color.copy(pulseColor)
        pulseMaterial.blending = isDark() ? THREE.AdditiveBlending : THREE.NormalBlending
        pulseMaterial.needsUpdate = true
        lineOpacity = isDark() ? DARK_LINE_OPACITY : LIGHT_LINE_OPACITY
        if (reduced) render()
      }

      const resize = (): void => {
        const width = Math.max(1, host.clientWidth)
        const height = Math.max(1, host.clientHeight)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatio))
        renderer.setSize(width, height, false)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        if (reduced) render()
      }

      const tick = (_time: number, deltaMs: number): void => {
        const delta = Math.min(deltaMs, 100) / 1000
        state.spin += delta * 0.07
        for (let slot = 0; slot < pulseCount; slot += 1) {
          pulseProgress[slot] += pulseSpeed[slot] * delta
          if (pulseProgress[slot] >= 1) {
            const arrived = pulseTo[slot]
            const next = nextPulseNode(adjacency, arrived, pulseFrom[slot], pulseRandom)
            if (next === null) {
              seedPulse(slot)
              pulseProgress[slot] = 0
            } else {
              pulseFrom[slot] = arrived
              pulseTo[slot] = next
              pulseProgress[slot] -= 1
            }
          }
          placePulse(slot)
        }
        render()
      }

      const onPointerMove = (event: PointerEvent): void => {
        const bounds = host.getBoundingClientRect()
        setTiltY(((event.clientX - bounds.left) / bounds.width - 0.5) * 2)
        setTiltX(((event.clientY - bounds.top) / bounds.height - 0.5) * 2)
      }

      const resizeObserver = new ResizeObserver(resize)
      resizeObserver.observe(host)
      resize()

      const visibilityObserver = new IntersectionObserver(
        (entries) => {
          state.visible = entries[0]?.isIntersecting ?? true
        },
        { threshold: 0 },
      )
      visibilityObserver.observe(host)

      let introTween: gsap.core.Tween | null = null
      let pulseTween: gsap.core.Tween | null = null
      let trigger: ScrollTrigger | null = null

      if (reduced) {
        render()
      } else {
        introTween = gsap.to(state, { intro: 1, duration: 2.4, ease: "power3.out" })
        pulseTween = gsap.to(accentMaterial, { size: 0.15, duration: 2.1, ease: "sine.inOut", yoyo: true, repeat: -1 })
        gsap.ticker.add(tick)
        window.addEventListener("pointermove", onPointerMove, { passive: true })
        if (scrollLinked) {
          trigger = ScrollTrigger.create({
            trigger: host.closest("section") ?? host,
            start: "top top",
            end: "bottom top",
            scrub: true,
            onUpdate: (self) => {
              state.scroll = self.progress
            },
          })
        }
      }

      teardown = () => {
        refreshPaletteRef.current = null
        gsap.ticker.remove(tick)
        window.removeEventListener("pointermove", onPointerMove)
        resizeObserver.disconnect()
        visibilityObserver.disconnect()
        introTween?.kill()
        pulseTween?.kill()
        trigger?.kill()
        gsap.killTweensOf(state)
        pointGeometry.dispose()
        lineGeometry.dispose()
        accentGeometry.dispose()
        pulseGeometry.dispose()
        pointMaterial.dispose()
        lineMaterial.dispose()
        accentMaterial.dispose()
        pulseMaterial.dispose()
        sprite.dispose()
        renderer.dispose()
        renderer.forceContextLoss()
      }
    }

    void start()

    return () => {
      disposed = true
      teardown()
    }
  }, [seed, scrollLinked, tier])

  return <canvas ref={canvasRef} aria-hidden className={cn("block h-full w-full", className)} />
}
