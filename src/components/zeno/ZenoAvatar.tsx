import { useReducedMotion } from "motion/react"
import { cn } from "#/lib/utils"

export type ZenoMood = "idle" | "thinking" | "error"

const RING_BACK = "M 2 33 A 30 10 0 0 1 62 33"
const RING_FRONT = "M 62 33 A 30 10 0 0 1 2 33"
const RING_LOOP = "M 62 33 A 30 10 0 1 1 2 33 A 30 10 0 1 1 62 33"
const ORBIT_BACK = "M 4 32 A 28 7 0 0 1 60 32"
const ORBIT_FRONT = "M 60 32 A 28 7 0 0 1 4 32"

export function ZenoAvatar({ mood = "idle", className }: { mood?: ZenoMood; className?: string }) {
  const reduced = useReducedMotion()
  const orbiting = mood === "thinking" && !reduced

  return (
    <svg viewBox="0 0 64 64" aria-hidden focusable="false" className={cn("shrink-0 overflow-visible", className)}>
      <g transform="rotate(44 32 32)" className="fill-none stroke-[var(--lab-orange)] opacity-45">
        <path d={ORBIT_BACK} strokeWidth="1.5" />
      </g>
      <g transform="rotate(-24 32 33)" className="fill-none stroke-[var(--lab-orange-light)] opacity-60">
        <path d={RING_BACK} strokeWidth="3.5" strokeLinecap="round" />
      </g>
      <circle cx="32" cy="32" r="19" className="fill-[var(--lab-orange)]" />
      <path d="M 48.5 22.6 A 19 19 0 0 1 17 43.7 C 31 47 45 38 48.5 22.6 Z" className="fill-black opacity-[0.18]" />
      <path
        d="M 18.5 27 A 14.5 14.5 0 0 1 28 17.5"
        className="fill-none stroke-white opacity-45"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {mood === "error" ? (
        <g className="stroke-white" strokeWidth="3" strokeLinecap="round">
          <path d="M 24 28 h 6" />
          <path d="M 36 28 h 6" />
        </g>
      ) : (
        <g className="zeno-eyes fill-white">
          <rect x="24.5" y="23" width="5" height="10" rx="2.5" />
          <rect x="36" y="23" width="5" height="10" rx="2.5" />
        </g>
      )}
      <g transform="rotate(44 32 32)" className="fill-none stroke-[var(--lab-orange)] opacity-45">
        <path d={ORBIT_FRONT} strokeWidth="1.5" />
      </g>
      <g transform="rotate(-24 32 33)">
        <path
          d={RING_FRONT}
          className="fill-none stroke-[var(--lab-orange-light)]"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {orbiting ? (
          <circle r="3.5" className="fill-[var(--lab-ink)]">
            <animateMotion dur="1.6s" repeatCount="indefinite" path={RING_LOOP} />
          </circle>
        ) : (
          <circle cx="60" cy="36" r="3" className="fill-[var(--lab-ink)]" />
        )}
      </g>
    </svg>
  )
}
