type FrameCallback = (time: number, delta: number) => void

type Subscriber = {
  callback: FrameCallback
  interval: number
  last: number
}

const MAX_DELTA_SECONDS = 0.1

const subscribers = new Set<Subscriber>()
let frameId = 0

function loop(now: number): void {
  frameId = requestAnimationFrame(loop)
  subscribers.forEach((subscriber) => {
    const elapsed = now - subscriber.last
    if (elapsed < subscriber.interval - 2) return
    subscriber.last = now
    subscriber.callback(now / 1000, Math.min(MAX_DELTA_SECONDS, elapsed / 1000))
  })
}

export function subscribeFrame(callback: FrameCallback, fps: number): () => void {
  const subscriber: Subscriber = { callback, interval: 1000 / Math.max(1, fps), last: 0 }
  subscribers.add(subscriber)
  if (subscribers.size === 1) frameId = requestAnimationFrame(loop)
  return () => {
    subscribers.delete(subscriber)
    if (subscribers.size === 0) cancelAnimationFrame(frameId)
  }
}
