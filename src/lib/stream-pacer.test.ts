import { describe, expect, it } from "vitest"
import { createStreamPacer, revealCount, type FrameScheduler } from "./stream-pacer"

function createManualScheduler(): FrameScheduler & { step: (now: number) => boolean; pending: () => boolean } {
  let nextId = 1
  const callbacks = new Map<number, (now: number) => void>()
  return {
    request: (callback) => {
      const id = nextId
      nextId += 1
      callbacks.set(id, callback)
      return id
    },
    cancel: (id) => {
      callbacks.delete(id)
    },
    step: (now) => {
      const entry = callbacks.entries().next()
      if (entry.done) return false
      const [id, callback] = entry.value
      callbacks.delete(id)
      callback(now)
      return true
    },
    pending: () => callbacks.size > 0,
  }
}

function setup(reducedMotion = false) {
  const scheduler = createManualScheduler()
  const revealed: string[] = []
  let drained = 0
  const pacer = createStreamPacer({
    onReveal: (text) => revealed.push(text),
    onDrained: () => {
      drained += 1
    },
    scheduler,
    reducedMotion,
  })
  return { scheduler, pacer, revealed, drainedCount: () => drained }
}

function runFrames(scheduler: ReturnType<typeof createManualScheduler>, frameMs = 16): number {
  let now = 0
  let frames = 0
  while (scheduler.pending() && frames < 10_000) {
    now += frameMs
    scheduler.step(now)
    frames += 1
  }
  return frames
}

describe("revealCount", () => {
  it("never reveals less than one character or more than is queued", () => {
    expect(revealCount(0, 0.016)).toBe(0)
    expect(revealCount(1, 0.016)).toBe(1)
    expect(revealCount(5, 1)).toBe(5)
  })

  it("speeds up as the backlog grows", () => {
    expect(revealCount(2000, 0.016)).toBeGreaterThan(revealCount(100, 0.016))
  })

  it("caps the time step so a stalled tab does not dump everything at once", () => {
    expect(revealCount(100_000, 5)).toBe(revealCount(100_000, 0.1))
  })
})

describe("createStreamPacer", () => {
  it("spreads a burst of tokens across several frames instead of one update", () => {
    const { scheduler, pacer, revealed } = setup()
    pacer.push("a".repeat(400))
    const frames = runFrames(scheduler)
    expect(frames).toBeGreaterThan(5)
    expect(revealed.length).toBe(frames)
    expect(revealed.join("")).toBe("a".repeat(400))
  })

  it("reveals text in the order it was pushed", () => {
    const { scheduler, pacer, revealed } = setup()
    pacer.push("Hello ")
    pacer.push("streaming ")
    pacer.push("world")
    runFrames(scheduler)
    expect(revealed.join("")).toBe("Hello streaming world")
  })

  it("reports drained only after finish and an empty queue", () => {
    const { scheduler, pacer, drainedCount } = setup()
    pacer.push("some text that needs a few frames to appear")
    pacer.finish()
    expect(drainedCount()).toBe(0)
    runFrames(scheduler)
    expect(drainedCount()).toBe(1)
  })

  it("reports drained immediately when finished with nothing queued", () => {
    const { pacer, drainedCount } = setup()
    pacer.finish()
    pacer.finish()
    expect(drainedCount()).toBe(1)
  })

  it("does not report drained while the stream is still open", () => {
    const { scheduler, pacer, drainedCount } = setup()
    pacer.push("partial")
    runFrames(scheduler)
    expect(drainedCount()).toBe(0)
  })

  it("flush reveals the remaining text at once and stops scheduling", () => {
    const { scheduler, pacer, revealed } = setup()
    pacer.push("b".repeat(300))
    scheduler.step(16)
    pacer.flush()
    expect(scheduler.pending()).toBe(false)
    expect(revealed.join("")).toBe("b".repeat(300))
  })

  it("cancel drops the unrevealed text and ignores later input", () => {
    const { scheduler, pacer, revealed, drainedCount } = setup()
    pacer.push("c".repeat(300))
    scheduler.step(16)
    const visible = revealed.join("")
    pacer.cancel()
    pacer.push("more")
    pacer.finish()
    expect(scheduler.pending()).toBe(false)
    expect(revealed.join("")).toBe(visible)
    expect(visible.length).toBeLessThan(300)
    expect(drainedCount()).toBe(0)
  })

  it("never splits a surrogate pair across two reveals", () => {
    const { scheduler, pacer, revealed } = setup()
    pacer.push("😀".repeat(200))
    runFrames(scheduler)
    for (const part of revealed) {
      const first = part.charCodeAt(0)
      const last = part.charCodeAt(part.length - 1)
      expect(first >= 0xdc00 && first <= 0xdfff).toBe(false)
      expect(last >= 0xd800 && last <= 0xdbff).toBe(false)
    }
    expect(revealed.join("")).toBe("😀".repeat(200))
  })

  it("reveals immediately when reduced motion is preferred", () => {
    const { scheduler, pacer, revealed, drainedCount } = setup(true)
    pacer.push("instant text")
    expect(revealed).toEqual(["instant text"])
    expect(scheduler.pending()).toBe(false)
    pacer.finish()
    expect(drainedCount()).toBe(1)
  })
})
