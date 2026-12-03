import { useRef } from "react"
import { Link } from "@tanstack/react-router"
import { useGSAP } from "@gsap/react"
import { ArrowRight } from "lucide-react"
import { Button } from "#/components/ui/button"
import { useIntroDone } from "#/hooks/useIntroDone"
import { HeroBackground } from "#/components/hero/HeroBackground"
import { ProfileIcon } from "#/components/ProfileIcon"
import { heroActionClass, outlinePillClass, primaryPillClass } from "#/components/deepmind/styles"
import { LAB_PROFILES } from "#/lib/domain/profiles"
import { gsap, prefersReducedMotion, registerGsap, SplitText } from "#/lib/gsap"
import { cn } from "#/lib/utils"

const SIGNALS: ReadonlyArray<{ value: string; label: string }> = [
  { value: "< 24h", label: "Brief reply" },
  { value: "Fixed", label: "Price scope" },
  { value: "Weekly", label: "Demo loop" },
]

export function HeroSection() {
  const rootRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const introDone = useIntroDone()

  useGSAP(
    () => {
      registerGsap()
      const heading = headingRef.current
      if (!heading || !introDone || prefersReducedMotion()) return

      SplitText.create(heading, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (split) =>
          gsap.from(split.lines, {
            yPercent: 110,
            duration: 1.2,
            ease: "power4.out",
            stagger: 0.14,
            delay: 0.25,
          }),
      })

      gsap.from("[data-hero-fade]", {
        opacity: 0,
        y: 20,
        duration: 1,
        ease: "power3.out",
        stagger: 0.12,
        delay: 0.85,
      })
    },
    { scope: rootRef, dependencies: [introDone] },
  )

  return (
    <section
      ref={rootRef}
      id="top"
      aria-labelledby="hero-heading"
      className="relative isolate flex min-h-svh flex-col overflow-hidden pt-24 pb-24 sm:pt-28 sm:pb-8"
    >
      <HeroBackground />

      <div className="dm-shell relative flex flex-1 items-center py-10">
        <div className="mx-auto max-w-[62rem] text-center">
          <h1 id="hero-heading" ref={headingRef} className="dm-display">
            We build the AI, automation and software that real teams run on
          </h1>
          <p data-hero-fade className="dm-lede mx-auto mt-8 max-w-xl">
            A small software house with a research habit. Brief in, working product out, production-grade and never a prototype.
          </p>
          <div data-hero-fade className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Button asChild className={cn(primaryPillClass, heroActionClass)}>
              <Link to="/" hash="contact">
                Start a brief
                <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" className={cn(outlinePillClass, heroActionClass)}>
              <Link to="/" hash="work">
                See our work
              </Link>
            </Button>
          </div>
          <ul data-hero-fade className="mt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-2">
            {LAB_PROFILES.map((profile) => (
              <li key={profile.key}>
                <a
                  href={profile.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 text-[15px] font-medium text-[var(--lab-ink-soft)] no-underline transition-colors hover:text-[var(--lab-orange)]"
                >
                  <ProfileIcon profile={profile.key} className="size-5" />
                  {profile.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="dm-shell relative">
        <dl
          data-hero-fade
          className="dm-section-rule mx-auto grid max-w-3xl grid-cols-3 pt-6 text-center"
        >
          {SIGNALS.map((signal) => (
            <div key={signal.label}>
              <dd className="font-display text-2xl tracking-tight text-[var(--lab-ink)] sm:text-3xl">
                {signal.value}
              </dd>
              <dt className="dm-body mt-1">{signal.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
