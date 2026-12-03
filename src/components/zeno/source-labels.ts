import type { ZenoSource, ZenoSourceKind } from "#/lib/zeno/types"

const KIND_LABELS: Record<ZenoSourceKind, string> = {
  project: "Project",
  research: "Research",
  service: "Service",
  lab: "X90 Labs",
  team: "Team",
}

export function describeSource(source: ZenoSource): string {
  return source.section ? `${KIND_LABELS[source.kind]} · ${source.section}` : KIND_LABELS[source.kind]
}
