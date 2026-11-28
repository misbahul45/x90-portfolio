export type FrameScheduler = {
  request: (callback: (now: number) => void) => number
  cancel: (id: number) => void
}

export type StreamPacerOptions = {
  onReveal: (text: string) => void
  onDrained: () => void
  scheduler?: FrameScheduler
  reducedMotion?: boolean
}

export type StreamPacer = {
  push: (text: string) => void
  finish: () => void
  flush: () => void
  cancel: () => void
}

const BASE_CHARS_PER_SECOND = 120
const CATCH_UP_PER_SECOND = 1.5
const MAX_FRAME_SECONDS = 0.1
const FIRST_FRAME_SECONDS = 1 / 60

function browserScheduler(): FrameScheduler {
  return {
    request: (callback) => window.requestAnimationFrame(callback),
    cancel: (id) => window.cancelAnimationFrame(id),
  }
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff
}

export function revealCount(queued: number, elapsedSeconds: number): number {
  const seconds = Math.min(elapsedSeconds, MAX_FRAME_SECONDS)
  const rate = Math.max(BASE_CHARS_PER_SECOND, queued * CATCH_UP_PER_SECOND)
  return Math.min(queued, Math.max(1, Math.ceil(rate * seconds)))
}

export function createStreamPacer(options: StreamPacerOptions): StreamPacer {
  const scheduler = options.scheduler ?? browserScheduler()
  const instant = options.reducedMotion ?? prefersReducedMotion()
  let queue = ""
  let frameId: number | null = null
  let lastFrameAt: number | null = null
  let finished = false
  let cancelled = false

  const stopFrame = (): void => {
    if (frameId !== null) scheduler.cancel(frameId)
    frameId = null
    lastFrameAt = null
  }

  const settle = (): void => {
    if (finished && !cancelled && queue.length === 0) options.onDrained()
  }

  const takeSlice = (count: number): string => {
    let end = count
    if (end < queue.length && isHighSurrogate(queue.charCodeAt(end - 1))) end += 1
    const slice = queue.slice(0, end)
    queue = queue.slice(end)
    return slice
  }

  const tick = (now: number): void => {
    frameId = null
    if (cancelled) return
    const elapsed = lastFrameAt === null ? FIRST_FRAME_SECONDS : (now - lastFrameAt) / 1000
    lastFrameAt = now
    const slice = takeSlice(revealCount(queue.length, elapsed))
    if (slice) options.onReveal(slice)
    if (queue.length > 0) {
      frameId = scheduler.request(tick)
    } else {
      lastFrameAt = null
      settle()
    }
  }

  const schedule = (): void => {
    if (frameId === null && !cancelled && queue.length > 0) frameId = scheduler.request(tick)
  }

  const flush = (): void => {
    stopFrame()
    if (cancelled || queue.length === 0) return
    const rest = queue
    queue = ""
    options.onReveal(rest)
  }

  return {
    push: (text) => {
      if (cancelled || !text) return
      queue += text
      if (instant) {
        flush()
        return
      }
      schedule()
    },
    finish: () => {
      if (finished || cancelled) return
      finished = true
      if (queue.length === 0 && frameId === null) settle()
    },
    flush,
    cancel: () => {
      cancelled = true
      queue = ""
      stopFrame()
    },
  }
}
