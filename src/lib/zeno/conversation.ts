import {
  ZENO_HISTORY_TURN_MAX,
  ZENO_MAX_HISTORY,
} from "#/lib/zeno/types"
import type { ZenoHistoryTurn, ZenoSource } from "#/lib/zeno/types"

export type ZenoMessageStatus = "streaming" | "done" | "stopped" | "error"

export type ZenoMessage = {
  id: string
  role: "user" | "assistant"
  content: string
  status: ZenoMessageStatus
  sources: ZenoSource[]
  errorText: string | null
}

export type ZenoPageKind =
  | "home"
  | "projects-index"
  | "project"
  | "research-index"
  | "research"
  | "about"
  | "other"

export type ZenoPage = { kind: ZenoPageKind; slug: string | null }

export function describePage(route: string): ZenoPage {
  const path = route.split("?")[0]?.split("#")[0] ?? "/"
  const [first, second] = path.split("/").filter(Boolean)
  if (!first) return { kind: "home", slug: null }
  if (first === "projects") return second ? { kind: "project", slug: second } : { kind: "projects-index", slug: null }
  if (first === "research") return second ? { kind: "research", slug: second } : { kind: "research-index", slug: null }
  if (first === "about") return { kind: "about", slug: null }
  return { kind: "other", slug: null }
}

export function trimHistory(turns: ZenoHistoryTurn[]): ZenoHistoryTurn[] {
  return turns
    .map((turn) => ({ role: turn.role, content: turn.content.trim().slice(0, ZENO_HISTORY_TURN_MAX) }))
    .filter((turn) => turn.content.length > 0)
    .slice(-ZENO_MAX_HISTORY)
}

export function historyFrom(messages: ZenoMessage[]): ZenoHistoryTurn[] {
  return trimHistory(messages.filter((message) => message.status !== "error"))
}

const DEFAULT_STARTERS = [
  "What does X90 Labs build?",
  "Draw the delivery pipeline as a flow",
  "What research has been published?",
  "How do I send a project brief?",
]

const STARTERS: Record<ZenoPageKind, string[]> = {
  home: DEFAULT_STARTERS,
  "projects-index": [
    "Which projects are published?",
    "Which projects use AI agents or RAG?",
    "Compare the services in a table",
    "How does a project go from brief to release?",
  ],
  project: [
    "What problem does this project solve?",
    "Draw its architecture as a flow",
    "Which research relates to it?",
    "Could you build something similar?",
  ],
  "research-index": [
    "What research has been published?",
    "Draw the research loop as a flow",
    "Explain the fine-tuning pipeline",
    "How does research feed into projects?",
  ],
  research: [
    "Summarise this research",
    "Draw the method as a flow",
    "What are its limits?",
    "Which projects apply it?",
  ],
  about: [
    "Who is behind X90 Labs?",
    "What is the long-term goal of the lab?",
    "Which tech stack do you use?",
    "How do engagements work?",
  ],
  other: DEFAULT_STARTERS,
}

export function startersFor(kind: ZenoPageKind): string[] {
  return STARTERS[kind]
}

export function followUpsFor(sources: ZenoSource[]): string[] {
  const document = sources.find((source) => source.kind === "project" || source.kind === "research")
  if (document) {
    return [`Draw how "${document.title}" works as a flow`, `What is related to "${document.title}"?`]
  }
  if (sources.some((source) => source.kind === "service")) {
    return ["Compare these services in a table", "Draw the delivery pipeline as a flow"]
  }
  return ["What services do you offer?", "How do I send a project brief?"]
}

function isStoredMessage(value: unknown): value is ZenoMessage {
  if (typeof value !== "object" || value === null) return false
  const candidate = value as Partial<ZenoMessage>
  return (
    typeof candidate.id === "string" &&
    (candidate.role === "user" || candidate.role === "assistant") &&
    typeof candidate.content === "string" &&
    typeof candidate.status === "string" &&
    Array.isArray(candidate.sources)
  )
}

export function restoreMessages(raw: string | null): ZenoMessage[] {
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(isStoredMessage)
      .map((message) => (message.status === "streaming" ? { ...message, status: "stopped" } : message))
  } catch {
    return []
  }
}
