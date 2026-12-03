import { createFileRoute } from "@tanstack/react-router"
import { HeroSection } from "#/components/hero/HeroSection"
import { WorkCarouselSection } from "#/components/deepmind/WorkCarouselSection"
import { LatestResearch } from "#/components/home/LatestResearch"
import { ServicesList } from "#/components/home/ServicesList"
import { LabSection } from "#/components/home/LabSection"
import { ProcessTimeline } from "#/components/home/ProcessTimeline"
import { TechStackGrid } from "#/components/home/TechStackGrid"
import { TestimonialCarousel } from "#/components/home/TestimonialCarousel"
import { ContactSection } from "#/components/home/ContactSection"
import { FinalCTA } from "#/components/home/FinalCTA"
import { LAB_PROFILES } from "#/lib/domain/profiles"
import { CONTACT_INFO, SERVICE_OFFERINGS } from "#/lib/domain/services"
import { DEFAULT_DESCRIPTION, DEFAULT_IMAGE, DEFAULT_TITLE, SITE_NAME, absoluteUrl, buildSeo } from "#/lib/seo"

export const Route = createFileRoute("/")({
  head: () =>
    buildSeo({
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      path: "/",
      structured: [
        {
          "@type": "ProfessionalService",
          "@id": absoluteUrl("/#organization"),
          name: SITE_NAME,
          url: absoluteUrl("/"),
          logo: absoluteUrl("/logo512.png"),
          image: absoluteUrl(DEFAULT_IMAGE),
          description: DEFAULT_DESCRIPTION,
          email: CONTACT_INFO.email,
          telephone: `+${CONTACT_INFO.whatsappNumber}`,
          sameAs: LAB_PROFILES.map((profile) => profile.url),
          makesOffer: SERVICE_OFFERINGS.map((service) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: service.title, description: service.description },
          })),
        },
        { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
      ],
    }),
  component: HomePage,
})

function HomePage() {
  return (
    <main>
      <HeroSection />
      <WorkCarouselSection />
      <LatestResearch />
      <ServicesList />
      <LabSection />
      <ProcessTimeline />
      <TechStackGrid />
      <TestimonialCarousel />
      <ContactSection />
      <FinalCTA />
    </main>
  )
}
