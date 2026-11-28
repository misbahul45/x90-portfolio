import { describe, expect, it } from "vitest"
import { parseChannels, rgba } from "./palette"

describe("parseChannels", () => {
  it("normalises space and comma separated triplets", () => {
    expect(parseChannels(" 156 182 220 ", "0, 0, 0")).toBe("156, 182, 220")
    expect(parseChannels("12,34,56", "0, 0, 0")).toBe("12, 34, 56")
  })

  it("falls back for malformed input", () => {
    expect(parseChannels("", "1, 2, 3")).toBe("1, 2, 3")
    expect(parseChannels("10 20", "1, 2, 3")).toBe("1, 2, 3")
    expect(parseChannels("10 20 300", "1, 2, 3")).toBe("1, 2, 3")
    expect(parseChannels("a b c", "1, 2, 3")).toBe("1, 2, 3")
  })
})

describe("rgba", () => {
  it("clamps alpha into the unit interval", () => {
    expect(rgba("1, 2, 3", 0.5)).toBe("rgba(1, 2, 3, 0.500)")
    expect(rgba("1, 2, 3", 4)).toBe("rgba(1, 2, 3, 1.000)")
    expect(rgba("1, 2, 3", -1)).toBe("rgba(1, 2, 3, 0.000)")
  })
})
