import { describe, expect, it, vi } from "vitest"
import { INTRO_FAILSAFE_MS, INTRO_INIT_SCRIPT } from "#/lib/intro/intro-state"

type Options = { path?: string; search?: string; reduced?: boolean; seen?: boolean; live?: boolean }

function run(options: Options): { mode: () => string; elapse: () => void } {
  const attributes = new Map<string, string>(options.live ? [["data-intro-live", ""]] : [])
  const timers: Array<() => void> = []
  const root = {
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    hasAttribute: (name: string) => attributes.has(name),
  }
  new Function("document", "location", "window", "sessionStorage", "setTimeout", INTRO_INIT_SCRIPT)(
    { documentElement: root },
    { pathname: options.path ?? "/", search: options.search ?? "" },
    { matchMedia: () => ({ matches: options.reduced ?? false }) },
    { getItem: () => (options.seen ? "1" : null) },
    vi.fn((callback: () => void, delay: number) => {
      expect(delay).toBe(INTRO_FAILSAFE_MS)
      timers.push(callback)
    }),
  )
  return {
    mode: () => attributes.get("data-intro") ?? "",
    elapse: () => timers.forEach((timer) => timer()),
  }
}

describe("intro init script", () => {
  it("plays once per session", () => {
    expect(run({}).mode()).toBe("play")
    expect(run({ seen: true }).mode()).toBe("skip")
    expect(run({ seen: true, search: "?intro=1" }).mode()).toBe("play")
  })

  it("never plays on admin or with reduced motion", () => {
    expect(run({ path: "/admin/login" }).mode()).toBe("skip")
    expect(run({ reduced: true, search: "?intro=1" }).mode()).toBe("skip")
  })

  it("releases the page when the app never takes over", () => {
    const stalled = run({})
    stalled.elapse()
    expect(stalled.mode()).toBe("skip")
    const live = run({ live: true })
    live.elapse()
    expect(live.mode()).toBe("play")
  })
})
