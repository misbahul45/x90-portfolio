import { ArrowUpRight, Mail } from "lucide-react"
import { InstrumentRings } from "#/components/background/InstrumentRings"
import { Reveal } from "#/components/deepmind/Reveal"
import { heroActionClass, outlinePillClass, primaryPillClass } from "#/components/deepmind/styles"
import { Button } from "#/components/ui/button"
import { CONTACT_INFO, buildWhatsappUrl } from "#/lib/domain/services"
import { cn } from "#/lib/utils"

export function FinalCTA() {
  return (
    <section
      aria-labelledby="cta-heading"
      className="dm-section dm-section-rule relative overflow-hidden"
    >
      <div aria-hidden className="fx-edge-fade pointer-events-none absolute inset-0">
        <div className="cta-stage absolute inset-0" />
        <div className="cta-box">
          <InstrumentRings variant="echo" />
        </div>
      </div>
      <div className="dm-shell relative py-6 sm:py-12">
        <Reveal className="mx-auto max-w-3xl text-center">
          <h2 id="cta-heading" className="dm-title">
            Have a problem worth engineering?
          </h2>
          <p className="dm-lede mx-auto mt-5 max-w-xl">
            Send the problem, the constraints or a rough brief. We reply within {CONTACT_INFO.responseTime}.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild className={cn(primaryPillClass, heroActionClass)}>
              <a
                href={buildWhatsappUrl("Hi X90 Labs, I would like to discuss a project.")}
                target="_blank"
                rel="noreferrer"
              >
                Chat on WhatsApp
                <ArrowUpRight aria-hidden />
              </a>
            </Button>
            <Button asChild variant="outline" className={cn(outlinePillClass, heroActionClass)}>
              <a href={`mailto:${CONTACT_INFO.email}`}>
                <Mail aria-hidden />
                {CONTACT_INFO.email}
              </a>
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
