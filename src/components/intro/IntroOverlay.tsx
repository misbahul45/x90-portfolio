import { useRef, useState } from "react"
import { useGSAP } from "@gsap/react"
import { Button } from "#/components/ui/button"
import { createNeuralScene } from "#/components/intro/neural-scene"
import type { NeuralScene, NeuralState } from "#/components/intro/neural-scene"
import { gsap, registerGsap } from "#/lib/gsap"
import { INTRO_ATTRIBUTE, INTRO_LIVE_ATTRIBUTE, hasIntroFinished, markIntroDone } from "#/lib/intro/intro-state"
import { LOOP_ANGLES, lightningPath, loopPath, loopPoint } from "#/lib/intro/neural-x"

const LOOPS = LOOP_ANGLES.map((angle) => ({ angle, path: loopPath(angle) }))
const BOLTS = [0, 1, 2, 3, 4, 5] as const
const BOLT_INTERVAL_SECONDS = 0.07
const READY_TIMEOUT_MS = 2500
const VIEW_BOX = "-120 -120 240 240"

function pageReady(): Promise<unknown> {
  const loaded = new Promise<void>((resolve) => {
    if (document.readyState === "complete") resolve()
    else window.addEventListener("load", () => resolve(), { once: true })
  })
  const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, READY_TIMEOUT_MS))
  return Promise.race([Promise.all([loaded, document.fonts.ready]), timeout])
}

function randomLoopPoint(): readonly [number, number] {
  const angle = LOOP_ANGLES[Math.floor(Math.random() * LOOP_ANGLES.length)]
  return loopPoint(Math.random() * Math.PI * 2, angle)
}

export function IntroOverlay() {
  const [gone, setGone] = useState(hasIntroFinished)
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<SVGSVGElement>(null)
  const boltRefs = useRef<Array<SVGPathElement | null>>([])
  const percentRef = useRef<HTMLSpanElement>(null)
  const skipRef = useRef<() => void>(() => undefined)

  useGSAP(
    () => {
      const root = rootRef.current
      const canvas = canvasRef.current
      const stage = stageRef.current
      const documentRoot = document.documentElement
      if (!root || !canvas || !stage) return
      if (documentRoot.getAttribute(INTRO_ATTRIBUTE) !== "play") {
        markIntroDone()
        setGone(true)
        return
      }
      documentRoot.setAttribute(INTRO_LIVE_ATTRIBUTE, "")
      registerGsap()

      const state: NeuralState & { progress: number } = { form: 0, charge: 0, progress: 0 }
      let scene: NeuralScene | null = null
      let disposed = false
      let exiting = false
      let lastBolt = 0

      void createNeuralScene(canvas, stage, state).then((created) => {
        if (disposed) created?.dispose()
        else scene = created
      })

      const tick = (time: number): void => {
        scene?.render(time)
        if (time - lastBolt < BOLT_INTERVAL_SECONDS) return
        lastBolt = time
        for (const bolt of boltRefs.current) {
          if (!bolt) continue
          bolt.setAttribute("d", lightningPath(randomLoopPoint(), randomLoopPoint(), Math.random))
          bolt.style.opacity = String(Math.random() < 0.55 ? state.charge : 0)
        }
      }
      gsap.ticker.add(tick)

      const showProgress = (): void => {
        const value = Math.round(state.progress)
        if (percentRef.current) percentRef.current.textContent = `${value}%`
        root.style.setProperty("--intro-progress", String(value / 100))
      }

      const select = gsap.utils.selector(root)
      const build = gsap.timeline()
      build
        .to(state, { progress: 90, duration: 2.3, ease: "power1.inOut", onUpdate: showProgress }, 0)
        .to(state, { form: 1, duration: 1.7, ease: "power2.inOut" }, 0)
        .to(state, { charge: 1, duration: 0.5, ease: "power2.in" }, 0.7)
        .fromTo(
          select("[data-intro-trace]"),
          { attr: { "stroke-dashoffset": 1 } },
          { attr: { "stroke-dashoffset": 0 }, duration: 1.15, ease: "power2.inOut", stagger: 0.18 },
          0.65,
        )
        .to(select("[data-intro-ribbon]"), { opacity: 1, duration: 0.55, ease: "power3.out" }, 1.75)
        .fromTo(
          select("[data-intro-mark]"),
          { scale: 0.94, transformOrigin: "50% 50%" },
          { scale: 1, duration: 0.8, ease: "elastic.out(1, 0.55)" },
          1.75,
        )
        .fromTo(
          select("[data-intro-word]"),
          { y: 28, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7, ease: "power4.out" },
          1.7,
        )
        .to(state, { charge: 0.25, duration: 0.5, ease: "power2.out" }, 2.1)

      const exit = (speed = 1): void => {
        if (exiting || disposed) return
        exiting = true
        gsap
          .timeline({ onComplete: () => setGone(true) })
          .timeScale(speed)
          .to(state, { progress: 100, duration: 0.2, onUpdate: showProgress })
          .add(markIntroDone, "+=0.1")
          .to(select("[data-intro-content]"), { scale: 1.12, opacity: 0, duration: 0.55, ease: "power3.in" }, "<")
          .fromTo(
            root,
            { clipPath: "circle(150% at 50% 45%)" },
            { clipPath: "circle(0% at 50% 45%)", duration: 0.75, ease: "power4.inOut" },
            "<0.15",
          )
      }

      void Promise.all([build.then(), pageReady()]).then(() => exit())

      skipRef.current = () => {
        build.progress(1)
        exit(2.4)
      }
      const onKeyDown = (event: KeyboardEvent): void => {
        if (event.key === "Escape" || event.key === "Tab") skipRef.current()
      }
      window.addEventListener("keydown", onKeyDown)

      return () => {
        disposed = true
        window.removeEventListener("keydown", onKeyDown)
        gsap.ticker.remove(tick)
        scene?.dispose()
      }
    },
    { scope: rootRef },
  )

  if (gone) return null

  return (
    <div ref={rootRef} className="intro-root">
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
      <div data-intro-content className="relative flex flex-col items-center gap-8">
        <svg ref={stageRef} viewBox={VIEW_BOX} aria-hidden className="intro-stage">
          <defs>
            <linearGradient id="intro-ribbon" gradientUnits="userSpaceOnUse" x1="-95" y1="-95" x2="95" y2="95">
              <stop offset="0" className="intro-stop-deep" />
              <stop offset="0.5" className="intro-stop-hot" />
              <stop offset="1" className="intro-stop-deep" />
            </linearGradient>
          </defs>
          <g data-intro-mark>
            {LOOPS.map((loop) => (
              <g key={`ribbon-${loop.angle}`} data-intro-ribbon className="opacity-0">
                <path d={loop.path} className="intro-shade" />
                <path d={loop.path} className="intro-ribbon" stroke="url(#intro-ribbon)" />
              </g>
            ))}
            {LOOPS.map((loop) => (
              <path
                key={`trace-${loop.angle}`}
                data-intro-trace
                d={loop.path}
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={1}
                className="intro-trace"
              />
            ))}
          </g>
          {BOLTS.map((bolt) => (
            <path
              key={bolt}
              ref={(node) => {
                boltRefs.current[bolt] = node
              }}
              className="intro-bolt"
            />
          ))}
        </svg>
        <p data-intro-word className="dm-title opacity-0">
          X90 Labs
        </p>
        <div role="status" aria-label="Loading X90 Labs" className="flex w-44 flex-col items-center gap-3">
          <span className="intro-bar" />
          <span ref={percentRef} aria-hidden className="dm-mono text-[var(--lab-ink-soft)]">
            0%
          </span>
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        onClick={() => skipRef.current()}
        className="absolute bottom-6 right-6 text-[var(--lab-ink-soft)] hover:text-[var(--lab-ink)]"
      >
        Skip intro
      </Button>
    </div>
  )
}
