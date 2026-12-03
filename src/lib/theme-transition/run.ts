import {
  FADE_MS,
  SOFT_EDGE,
  SWEEP_MS,
  buildThemeNeurons,
  coverRadius,
  frontAt,
  neuronLook,
  reachAt,
} from "#/lib/theme-transition/neurons"
import type { Origin, ThemeNeuron } from "#/lib/theme-transition/neurons"

const TRANSITION_CLASS = "theme-transition"
const ORIGIN_PROPERTIES = ["--theme-x", "--theme-y", "--theme-soft"] as const
const SWEEP_STEPS = 96

type Colors = { before: string; after: string; accent: string }

let active = false

function readColors(): Colors {
  const styles = getComputedStyle(document.documentElement)
  const read = (name: string): string => styles.getPropertyValue(name).trim()
  return { before: read("--lab-bg"), after: read("--lab-ink"), accent: read("--lab-orange") }
}

function drawNeurons(
  context: CanvasRenderingContext2D,
  neurons: ThemeNeuron[],
  colors: Colors,
  progress: number,
  radius: number,
  elapsed: number,
  fade: number,
): void {
  const front = Math.max(0, frontAt(progress, radius) - SOFT_EDGE / 2)
  const reach = reachAt(progress, radius)
  context.clearRect(0, 0, window.innerWidth, window.innerHeight)

  for (const neuron of neurons) {
    const look = neuronLook(neuron.distance, front, reach)
    const alpha = look.alpha * fade
    if (alpha <= 0.01) continue
    const parent = neuron.parent >= 0 ? neurons[neuron.parent] : null
    const bend = (neuron.spark - 0.5) * 26
    const paint = (color: string, weight: number): void => {
      if (weight <= 0.01) return
      context.globalAlpha = alpha * weight
      context.strokeStyle = color
      context.fillStyle = color
      if (parent) {
        context.lineWidth = 1.2
        context.beginPath()
        context.moveTo(parent.x, parent.y)
        context.quadraticCurveTo(
          (parent.x + neuron.x) / 2 + bend,
          (parent.y + neuron.y) / 2 - bend,
          neuron.x,
          neuron.y,
        )
        context.stroke()
      }
      context.beginPath()
      context.arc(neuron.x, neuron.y, 1.8 + neuron.spark * 2.4, 0, Math.PI * 2)
      context.fill()
    }
    paint(colors.before, 1 - look.flipped)
    paint(colors.after, look.flipped * 0.7)

    const charge = 1 - Math.min(1, Math.abs(front - neuron.distance) / 90)
    if (!parent || (charge <= 0 && neuron.spark < 0.72)) continue
    const along = (elapsed / 260 + neuron.spark) % 1
    context.globalAlpha = alpha * Math.max(charge, 0.55)
    context.fillStyle = colors.accent
    context.beginPath()
    context.arc(
      parent.x + (neuron.x - parent.x) * along,
      parent.y + (neuron.y - parent.y) * along,
      1.8 + charge * 2.2,
      0,
      Math.PI * 2,
    )
    context.fill()
  }
  context.globalAlpha = 1
}

function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.className = "theme-neurons"
  canvas.setAttribute("aria-hidden", "true")
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(window.innerWidth * ratio)
  canvas.height = Math.round(window.innerHeight * ratio)
  canvas.getContext("2d")?.setTransform(ratio, 0, 0, ratio, 0, 0)
  return canvas
}

export function runThemeTransition(origin: Origin, commit: () => void): void {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  if (active || reduced || typeof document.startViewTransition !== "function") {
    commit()
    return
  }
  active = true

  const root = document.documentElement
  const canvas = createCanvas()
  const radius = coverRadius(origin, window.innerWidth, window.innerHeight) + SOFT_EDGE
  const spacing = window.innerWidth < 768 ? 66 : 88
  const neurons = buildThemeNeurons(origin, window.innerWidth, window.innerHeight, spacing)
  const finish = (): void => {
    canvas.remove()
    ORIGIN_PROPERTIES.forEach((property) => root.style.removeProperty(property))
    root.classList.remove(TRANSITION_CLASS)
    active = false
  }

  root.style.setProperty(ORIGIN_PROPERTIES[0], `${origin.x}px`)
  root.style.setProperty(ORIGIN_PROPERTIES[1], `${origin.y}px`)
  root.style.setProperty(ORIGIN_PROPERTIES[2], `${SOFT_EDGE}px`)
  root.classList.add(TRANSITION_CLASS)
  const transition = document.startViewTransition(() => {
    commit()
    document.body.append(canvas)
  })

  transition.ready
    .then(() => {
      const context = canvas.getContext("2d")
      if (!context) {
        finish()
        return
      }
      const colors = readColors()
      const fronts = Array.from(
        { length: SWEEP_STEPS + 1 },
        (_, step) => `${frontAt(step / SWEEP_STEPS, radius)}px`,
      )
      const sweep = root.animate(
        { "--theme-front": fronts },
        { duration: SWEEP_MS, easing: "linear", fill: "both", pseudoElement: "::view-transition-new(root)" },
      )
      sweep.pause()
      let finishedAt: number | null = null
      const step = (now: number): void => {
        if (sweep.playState === "finished") finishedAt ??= now
        const elapsed = finishedAt === null ? Number(sweep.currentTime ?? 0) : SWEEP_MS + now - finishedAt
        const progress = Math.min(1, elapsed / SWEEP_MS)
        const fade = 1 - Math.max(0, elapsed - SWEEP_MS) / FADE_MS
        if (fade <= 0) {
          sweep.cancel()
          finish()
          return
        }
        drawNeurons(context, neurons, colors, progress, radius, elapsed, fade)
        requestAnimationFrame(step)
      }
      requestAnimationFrame((first) => {
        step(first)
        requestAnimationFrame(() => sweep.play())
      })
    })
    .catch(finish)
}
