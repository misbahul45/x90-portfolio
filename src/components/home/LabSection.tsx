import { useState } from "react"
import { ArrowUpRight } from "lucide-react"
import { Reveal } from "#/components/deepmind/Reveal"
import { PipelineFlow } from "#/components/deepmind/PipelineFlow"
import { ProfileIcon } from "#/components/ProfileIcon"
import { SectionHeader } from "#/components/deepmind/SectionHeader"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "#/components/ui/tabs"
import { PIPELINES, type PipelineKey } from "#/lib/domain/pipelines"
import { LAB_PROFILES } from "#/lib/domain/profiles"

const triggerClass =
  "h-auto flex-none justify-start rounded-none border-0 bg-transparent px-0 pb-5 pt-6 text-left text-2xl font-medium leading-tight tracking-tight text-[var(--lab-ink-soft)] shadow-none before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-[var(--lab-line)] after:hidden hover:text-[var(--lab-ink)] data-[state=active]:bg-transparent data-[state=active]:text-[var(--lab-ink)] data-[state=active]:before:bg-[var(--lab-orange)] dark:data-[state=active]:bg-transparent"

export function LabSection() {
  const [value, setValue] = useState<PipelineKey>("delivery")

  return (
    <section id="lab" aria-labelledby="lab-heading" className="dm-section dm-section-rule">
      <div className="dm-shell">
        <Reveal>
          <SectionHeader
            headingId="lab-heading"
            title="From the lab"
          />
        </Reveal>

        <Tabs
          value={value}
          onValueChange={(next) => setValue(next as PipelineKey)}
          className="mt-12 gap-8"
        >
          <TabsList
            variant="line"
            aria-label="Pipelines"
            className="grid h-auto w-full grid-cols-1 justify-stretch gap-x-8 gap-y-0 p-0 group-data-[orientation=horizontal]/tabs:h-auto sm:grid-cols-3"
          >
            {PIPELINES.map((pipeline) => (
              <TabsTrigger key={pipeline.key} value={pipeline.key} className={triggerClass}>
                {pipeline.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {PIPELINES.map((pipeline) => (
            <TabsContent key={pipeline.key} value={pipeline.key} className="min-w-0">
              <p className="dm-lede max-w-3xl">{pipeline.summary}</p>
              <PipelineFlow pipeline={pipeline} className="mt-8" />
            </TabsContent>
          ))}
        </Tabs>

        <Reveal className="mt-16">
          <h3 className="dm-card-title">Public profiles</h3>
          <ul className="mt-6 grid gap-x-8 border-b border-[var(--lab-line)] sm:grid-cols-2">
            {LAB_PROFILES.map((profile) => (
              <li key={profile.url}>
                <a href={profile.url} target="_blank" rel="noreferrer" className="dm-row dm-link">
                  <span className="flex min-w-0 items-center gap-4">
                    <ProfileIcon profile={profile.key} className="size-8 shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-[15px] font-medium">{profile.name}</span>
                      <span className="dm-body block truncate">{profile.handle}</span>
                    </span>
                  </span>
                  <ArrowUpRight className="size-5 shrink-0" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
