import { useEffect, useRef, useState } from "react"
import { createStreamPacer } from "#/lib/stream-pacer"
import type { StreamPacer } from "#/lib/stream-pacer"
import { historyFrom, restoreMessages } from "#/lib/zeno/conversation"
import type { ZenoMessage } from "#/lib/zeno/conversation"
import { createStreamParser } from "#/lib/zeno/stream"
import type { ZenoStage, ZenoStreamEvent } from "#/lib/zeno/types"

const UNREACHABLE = "Zeno could not be reached. Check your connection and try again."

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: { message?: string } }
    return body.error?.message ?? UNREACHABLE
  } catch {
    return UNREACHABLE
  }
}

async function readEvents(
  body: ReadableStream<Uint8Array>,
  onEvent: (event: ZenoStreamEvent) => void,
): Promise<void> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  const parse = createStreamParser()
  while (true) {
    const { value, done } = await reader.read()
    if (done) return
    parse(decoder.decode(value, { stream: true })).forEach(onEvent)
  }
}

function loadStored(storageKey: string): ZenoMessage[] {
  if (typeof window === "undefined") return []
  try {
    return restoreMessages(window.sessionStorage.getItem(storageKey))
  } catch {
    return []
  }
}

function message(role: ZenoMessage["role"], content: string, status: ZenoMessage["status"]): ZenoMessage {
  return { id: crypto.randomUUID(), role, content, status, sources: [], errorText: null }
}

export function useZeno(route: string, storageKey: string) {
  const [messages, setMessages] = useState<ZenoMessage[]>(() => loadStored(storageKey))
  const [stage, setStage] = useState<ZenoStage | null>(null)
  const messagesRef = useRef(messages)
  const abortRef = useRef<AbortController | null>(null)
  const pacerRef = useRef<StreamPacer | null>(null)

  const streaming = messages.some((entry) => entry.status === "streaming")

  function commit(next: (current: ZenoMessage[]) => ZenoMessage[]): void {
    messagesRef.current = next(messagesRef.current)
    setMessages(messagesRef.current)
  }

  function patch(id: string, change: (entry: ZenoMessage) => Partial<ZenoMessage>): void {
    commit((current) => current.map((entry) => (entry.id === id ? { ...entry, ...change(entry) } : entry)))
  }

  function halt(): void {
    abortRef.current?.abort()
    abortRef.current = null
    pacerRef.current?.cancel()
    pacerRef.current = null
  }

  useEffect(() => {
    if (streaming) return
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(messages.slice(-24)))
    } catch {
      return
    }
  }, [messages, storageKey, streaming])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
      pacerRef.current?.cancel()
    }
  }, [])

  async function run(prompt: string, base: ZenoMessage[]): Promise<void> {
    halt()
    const reply = message("assistant", "", "streaming")
    const history = historyFrom(base)
    commit(() => [...base, message("user", prompt, "done"), reply])
    setStage("retrieving")

    const controller = new AbortController()
    abortRef.current = controller
    const pacer = createStreamPacer({
      onReveal: (text) => patch(reply.id, (entry) => ({ content: entry.content + text })),
      onDrained: () => patch(reply.id, () => ({ status: "done" })),
    })
    pacerRef.current = pacer

    const fail = (errorText: string): void => {
      pacer.flush()
      pacer.cancel()
      patch(reply.id, () => ({ status: "error", errorText }))
    }

    let settled = false
    try {
      const response = await fetch("/api/zeno/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prompt, route, history }),
        signal: controller.signal,
      })
      if (!response.ok || !response.body) {
        fail(await readError(response))
        return
      }
      await readEvents(response.body, (event) => {
        if (controller.signal.aborted) return
        if (event.type === "stage") setStage(event.stage)
        else if (event.type === "sources") patch(reply.id, () => ({ sources: event.sources }))
        else if (event.type === "token") pacer.push(event.text)
        else if (event.type === "done") {
          settled = true
          pacer.finish()
        } else {
          settled = true
          fail(event.message)
        }
      })
      if (!settled && !controller.signal.aborted) fail("The answer was cut off. Please try again.")
    } catch {
      if (!controller.signal.aborted) fail(UNREACHABLE)
    }
  }

  function ask(prompt: string): void {
    const trimmed = prompt.trim()
    if (!trimmed || messagesRef.current.some((entry) => entry.status === "streaming")) return
    void run(trimmed, messagesRef.current)
  }

  function regenerate(): void {
    const index = messagesRef.current.map((entry) => entry.role).lastIndexOf("user")
    if (index === -1) return
    void run(messagesRef.current[index].content, messagesRef.current.slice(0, index))
  }

  function stop(): void {
    pacerRef.current?.flush()
    halt()
    commit((current) =>
      current.map((entry) => (entry.status === "streaming" ? { ...entry, status: "stopped" } : entry)),
    )
  }

  function reset(): void {
    halt()
    commit(() => [])
  }

  return { messages, stage, streaming, ask, regenerate, stop, reset }
}
