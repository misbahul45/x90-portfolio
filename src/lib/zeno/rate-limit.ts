export type RateLimiter = (key: string, now?: number) => boolean

const MAX_KEYS = 5000

export function createRateLimiter(options: { limit: number; windowMs: number }): RateLimiter {
  const buckets = new Map<string, { used: number; resetAt: number }>()
  return (key, now = Date.now()) => {
    const bucket = buckets.get(key)
    if (!bucket || bucket.resetAt <= now) {
      if (buckets.size >= MAX_KEYS) {
        for (const [entry, value] of buckets) if (value.resetAt <= now) buckets.delete(entry)
        if (buckets.size >= MAX_KEYS) buckets.clear()
      }
      buckets.set(key, { used: 1, resetAt: now + options.windowMs })
      return true
    }
    if (bucket.used >= options.limit) return false
    bucket.used += 1
    return true
  }
}
