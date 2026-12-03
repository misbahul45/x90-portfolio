export type ZenoSourceKind = "project" | "research" | "service" | "lab" | "team"

export type ZenoSource = {
  n: number
  id: string
  kind: ZenoSourceKind
  title: string
  section: string | null
  excerpt: string
  url: string
}

export type ZenoStage = "retrieving" | "writing"

export type ZenoStreamEvent =
  | { type: "stage"; stage: ZenoStage }
  | { type: "sources"; sources: ZenoSource[] }
  | { type: "token"; text: string }
  | { type: "done" }
  | { type: "error"; message: string }

export type ZenoHistoryTurn = {
  role: "user" | "assistant"
  content: string
}

export const ZENO_MAX_INPUT = 2000
export const ZENO_MAX_HISTORY = 6
export const ZENO_HISTORY_TURN_MAX = 2400
export const ZENO_MAX_SOURCES = 6
export const ZENO_OPEN_EVENT = "zeno:open"
