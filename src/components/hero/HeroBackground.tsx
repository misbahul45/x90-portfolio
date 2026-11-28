import { InstrumentRings } from "#/components/background/InstrumentRings"
import { FieldCanvas } from "#/components/deepmind/FieldCanvas"

export function HeroBackground() {
  return (
    <div aria-hidden className="hero-fade-bottom pointer-events-none absolute inset-0 overflow-hidden">
      <div className="hero-stage absolute inset-0" />
      <div className="hero-box">
        <InstrumentRings />
      </div>
      <div className="hero-box">
        <FieldCanvas seed="x90-hero" />
      </div>
      <div className="hero-scrim absolute inset-0" />
    </div>
  )
}
