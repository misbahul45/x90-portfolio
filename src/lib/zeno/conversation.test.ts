import { describe, expect, it } from "vitest"
import { citedNumbers, splitCitations } from "#/lib/zeno/citations"
import { describePage, historyFrom, restoreMessages } from "#/lib/zeno/conversation"
import type { ZenoMessage } from "#/lib/zeno/conversation"
import { createRateLimiter } from "#/lib/zeno/rate-limit"
import { createStreamParser, encodeEvent } from "#/lib/zeno/stream"
import { ZENO_HISTORY_TURN_MAX, ZENO_MAX_HISTORY } from "#/lib/zeno/types"

const turn = (role: ZenoMessage["role"], content: string, status: ZenoMessage["status"] = "done"): ZenoMessage => ({
  id: `${role}-${content.slice(0, 8)}`,
  role,
  content,
  status,
  sources: [],
  errorText: null,
})

describe("history", () => {
  it("trims long and empty turns so the next request stays valid", () => {
    const history = historyFrom([
      turn("user", "q"),
      turn("assistant", "x".repeat(9000)),
      turn("assistant", "", "stopped"),
      turn("assistant", "boom", "error"),
    ])
    expect(history).toHaveLength(2)
    expect(history[1].content).toHaveLength(ZENO_HISTORY_TURN_MAX)
  })

  it("keeps only the most recent turns", () => {
    const history = historyFrom(Array.from({ length: 20 }, (_, index) => turn("user", `q${index}`)))
    expect(history).toHaveLength(ZENO_MAX_HISTORY)
    expect(history.at(-1)?.content).toBe("q19")
  })
})

describe("restoreMessages", () => {
  it("ignores broken storage and closes unfinished answers", () => {
    expect(restoreMessages("{nope")).toEqual([])
    expect(restoreMessages(JSON.stringify([{ id: 1 }]))).toEqual([])
    expect(restoreMessages(JSON.stringify([turn("assistant", "half", "streaming")]))[0].status).toBe("stopped")
  })
})

describe("describePage", () => {
  it("reads the page kind and slug", () => {
    expect(describePage("/")).toEqual({ kind: "home", slug: null })
    expect(describePage("/projects/invoice-bot#x")).toEqual({ kind: "project", slug: "invoice-bot" })
    expect(describePage("/research")).toEqual({ kind: "research-index", slug: null })
  })
})

describe("citations", () => {
  it("splits single, grouped and adjacent markers", () => {
    expect(splitCitations("A [1] B [2, 3][1]", 3).flatMap((part) => (part.type === "cite" ? [part.n] : []))).toEqual([
      1, 2, 3, 1,
    ])
  })

  it("leaves unknown numbers and code untouched", () => {
    expect(splitCitations("array[0] and [9]", 3)).toEqual([{ type: "text", value: "array[0] and [9]" }])
    expect(citedNumbers("Use `x[1]` then\n```\ny[2]\n```\nsee [3].", 3)).toEqual([3])
  })
})

describe("stream parser", () => {
  it("joins frames split across network chunks and skips junk", () => {
    const parse = createStreamParser()
    const frame = encodeEvent({ type: "token", text: "hi" })
    expect(parse(frame.slice(0, 10))).toEqual([])
    expect(parse(`${frame.slice(10)}data: {bad\n\n`)).toEqual([{ type: "token", text: "hi" }])
  })
})

describe("rate limiter", () => {
  it("blocks after the limit and resets with the window", () => {
    const allow = createRateLimiter({ limit: 2, windowMs: 1000 })
    expect([allow("a", 0), allow("a", 1), allow("a", 2), allow("b", 2), allow("a", 1001)]).toEqual([
      true, true, false, true, true,
    ])
  })
})
