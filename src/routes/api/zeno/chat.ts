import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { ChatOpenAI } from "@langchain/openai"
import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages"
import { env } from "#/env"
import { describePage, trimHistory } from "#/lib/zeno/conversation"
import { loadKnowledge } from "#/lib/zeno/knowledge.server"
import { buildSourceBlock, buildSystemPrompt, isDeniedPrompt } from "#/lib/zeno/prompt"
import { createRateLimiter } from "#/lib/zeno/rate-limit"
import { rankPassages, toSources } from "#/lib/zeno/retrieval"
import { encodeEvent } from "#/lib/zeno/stream"
import { ZENO_MAX_INPUT } from "#/lib/zeno/types"
import type { ZenoHistoryTurn, ZenoStreamEvent } from "#/lib/zeno/types"

const MAX_BODY_CHARS = 100_000

const inputSchema = z.object({
  prompt: z.string().trim().min(1).max(ZENO_MAX_INPUT),
  route: z.string().max(500).default("/"),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() }))
    .max(40)
    .default([]),
})

const allow = createRateLimiter({ limit: 20, windowMs: 60_000 })

function clientKey(request: Request): string {
  return (
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "anon"
  )
}

function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ ok: false, error: { message } }), {
    status,
    headers: { "content-type": "application/json" },
  })
}

function chunkText(content: unknown): string {
  if (typeof content === "string") return content
  if (!Array.isArray(content)) return ""
  return content
    .map((part: unknown) =>
      typeof part === "object" && part !== null && "text" in part && typeof part.text === "string" ? part.text : "",
    )
    .join("")
}

async function* answer(
  input: { prompt: string; route: string; history: ZenoHistoryTurn[] },
  signal: AbortSignal,
): AsyncGenerator<ZenoStreamEvent> {
  yield { type: "stage", stage: "retrieving" }

  const knowledge = await loadKnowledge()
  const page = describePage(input.route)
  const currentDocId =
    page.slug && (page.kind === "project" || page.kind === "research") ? `${page.kind}:${page.slug}` : null
  const previousQuestion = [...input.history].reverse().find((turn) => turn.role === "user")?.content ?? ""
  const query = input.prompt.length < 40 ? `${input.prompt} ${previousQuestion}` : input.prompt
  const ranked = rankPassages({ query, passages: knowledge.passages, currentDocId })

  yield { type: "sources", sources: toSources(ranked) }

  if (!env.FLAZZ_API_KEY) {
    yield { type: "error", message: "Zeno is offline right now. The pages below are the closest match." }
    return
  }

  const model = new ChatOpenAI({
    apiKey: env.FLAZZ_API_KEY,
    configuration: { baseURL: env.FLAZZ_BASE_URL ?? "https://ai.flaz.id/v1" },
    model: env.FLAZZ_MODEL ?? "gpt-4.1-mini",
    temperature: 0.2,
    maxTokens: 1100,
    timeout: 45_000,
    maxRetries: 1,
    streaming: true,
  })

  const currentPageTitle =
    knowledge.passages.find((passage) => passage.docId === currentDocId)?.title ?? null

  const stream = await model.stream(
    [
      new SystemMessage(
        buildSystemPrompt({ ranked, currentPageTitle, published: knowledge.published }),
      ),
      new SystemMessage(buildSourceBlock(ranked)),
      ...input.history.map((turn) =>
        turn.role === "assistant"
          ? new AIMessage(turn.content.replace(/\[\d{1,2}(?:\s*,\s*\d{1,2})*\]/g, ""))
          : new HumanMessage(turn.content),
      ),
      new HumanMessage(input.prompt),
    ],
    { signal },
  )

  yield { type: "stage", stage: "writing" }

  for await (const chunk of stream) {
    const text = chunkText(chunk.content)
    if (text) yield { type: "token", text }
  }
  yield { type: "done" }
}

function streamResponse(input: z.infer<typeof inputSchema>, request: Request): Response {
  const encoder = new TextEncoder()
  const abort = new AbortController()
  request.signal.addEventListener("abort", () => abort.abort(), { once: true })

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ZenoStreamEvent): void => {
        if (!abort.signal.aborted) controller.enqueue(encoder.encode(encodeEvent(event)))
      }
      try {
        for await (const event of answer({ ...input, history: trimHistory(input.history) }, abort.signal)) {
          if (abort.signal.aborted) break
          send(event)
        }
      } catch (error) {
        if (!abort.signal.aborted) {
          console.error("[zeno] answer failed", error)
          send({ type: "error", message: "Zeno could not finish this answer. Please try again." })
        }
      } finally {
        if (!abort.signal.aborted) controller.close()
      }
    },
    cancel() {
      abort.abort()
    },
  })

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      "x-accel-buffering": "no",
    },
  })
}

export const Route = createFileRoute("/api/zeno/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
          return jsonError("Expected a JSON body.", 415)
        }
        if (!allow(clientKey(request))) {
          return jsonError("Too many questions in a minute. Wait a moment and try again.", 429)
        }
        const raw = await request.text()
        if (raw.length > MAX_BODY_CHARS) return jsonError("Request is too large.", 413)
        let body: unknown
        try {
          body = JSON.parse(raw)
        } catch {
          return jsonError("Invalid JSON.", 400)
        }
        const parsed = inputSchema.safeParse(body)
        if (!parsed.success) return jsonError("That question is empty or too long.", 400)
        if (isDeniedPrompt(parsed.data.prompt)) {
          return jsonError("Zeno can only help with X90 Labs projects, research and services.", 400)
        }
        return streamResponse(parsed.data, request)
      },
    },
  },
})
