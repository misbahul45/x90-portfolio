import { useId } from "react"
import { cn } from "#/lib/utils"

type InstrumentRingsProps = {
  variant?: "hero" | "echo"
  className?: string
}

const CENTER = 500
const OUTER_RADIUS = 470
const QUARTER_TURN = `rotate(-90 ${CENTER} ${CENTER})`

type TickScale = {
  radius: number
  dash: number
  pitch: number
  className: string
}

const TICK_SCALES: ReadonlyArray<TickScale> = [
  { radius: 462, dash: 0.22, pitch: 2.5, className: "ring-tick-minor" },
  { radius: 458, dash: 0.32, pitch: 15, className: "ring-tick-major" },
  { radius: 454, dash: 0.45, pitch: 90, className: "ring-tick-quad" },
]

function GraduatedScale({ scales }: { scales: ReadonlyArray<TickScale> }) {
  return (
    <g className="ring-spin">
      {scales.map((scale) => (
        <circle
          key={scale.className}
          cx={CENTER}
          cy={CENTER}
          r={scale.radius}
          pathLength={360}
          strokeDasharray={`${scale.dash} ${scale.pitch - scale.dash}`}
          strokeDashoffset={scale.dash / 2}
          transform={QUARTER_TURN}
          className={scale.className}
        />
      ))}
    </g>
  )
}

export function InstrumentRings({ variant = "hero", className }: InstrumentRingsProps) {
  const uid = useId()
  const axisX = `${uid}-axis-x`
  const axisY = `${uid}-axis-y`
  const isHero = variant === "hero"

  return (
    <svg
      viewBox="0 0 1000 1000"
      aria-hidden
      focusable="false"
      className={cn("ring-reveal absolute inset-0 h-full w-full overflow-visible", className)}
    >
      {isHero ? (
        <>
          <defs>
            <linearGradient id={axisX} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1000" y2="0">
              <stop offset="0" className="ring-axis-stop" stopOpacity="0" />
              <stop offset="0.5" className="ring-axis-stop" stopOpacity="0.2" />
              <stop offset="1" className="ring-axis-stop" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={axisY} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1000">
              <stop offset="0" className="ring-axis-stop" stopOpacity="0" />
              <stop offset="0.5" className="ring-axis-stop" stopOpacity="0.2" />
              <stop offset="1" className="ring-axis-stop" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line x1="-200" y1={CENTER} x2="1200" y2={CENTER} stroke={`url(#${axisX})`} strokeWidth="1" />
          <line x1={CENTER} y1="-200" x2={CENTER} y2="1200" stroke={`url(#${axisY})`} strokeWidth="1" />
        </>
      ) : null}

      <circle cx={CENTER} cy={CENTER} r="560" className="ring-faint" />
      <circle cx={CENTER} cy={CENTER} r={OUTER_RADIUS} className="ring-line" />
      <GraduatedScale scales={isHero ? TICK_SCALES : TICK_SCALES.slice(1)} />

      {isHero ? (
        <>
          <circle cx={CENTER} cy={CENTER} r="380" className="ring-faint" />
          <g className="ring-spin-reverse">
            <circle
              cx={CENTER}
              cy={CENTER}
              r="380"
              pathLength={360}
              strokeDasharray="0 6"
              strokeLinecap="round"
              className="ring-dashed"
            />
          </g>
          <circle cx={CENTER} cy={CENTER} r="300" className="ring-line" />
          <g className="ring-orbit">
            <circle cx={CENTER + 380} cy={CENTER} r="2.8" className="ring-signal" />
          </g>
        </>
      ) : null}

      <circle
        cx={CENTER}
        cy={CENTER}
        r={OUTER_RADIUS}
        pathLength={360}
        strokeDasharray="90 270"
        transform={QUARTER_TURN}
        className="ring-index ring-draw"
      />
      <line x1={CENTER + 440} y1={CENTER} x2={CENTER + 492} y2={CENTER} className="ring-index" />
      <circle cx={CENTER + OUTER_RADIUS} cy={CENTER} r="10" className="ring-index-halo" />
      <circle cx={CENTER + OUTER_RADIUS} cy={CENTER} r="3.4" className="ring-index-dot" />
    </svg>
  )
}
