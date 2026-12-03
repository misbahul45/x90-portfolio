import { describe, expect, it } from "vitest"
import { FLOW_NODE_WIDTH, layerFlowchart, layoutFlowchart, parseFlowchart } from "#/lib/zeno/flowchart"

const source = `flowchart TD
  A["Brief"] --> B["Scope (fixed)"]
  B --> C{"Approved?"}
  C -->|yes| D([Build])
  C -- no --> A
  D -.-> E((Ship)); style A fill:#fff`

describe("parseFlowchart", () => {
  it("reads nodes, shapes, labels and loops", () => {
    const chart = parseFlowchart(source)
    expect(chart?.nodes.map((node) => [node.id, node.label, node.shape])).toEqual([
      ["A", "Brief", "box"],
      ["B", "Scope (fixed)", "box"],
      ["C", "Approved?", "decision"],
      ["D", "Build", "round"],
      ["E", "Ship", "round"],
    ])
    expect(chart?.edges.map((edge) => [edge.from, edge.to, edge.label, edge.dashed])).toEqual([
      ["A", "B", null, false],
      ["B", "C", null, false],
      ["C", "D", "yes", false],
      ["C", "A", "no", false],
      ["D", "E", null, true],
    ])
  })

  it("supports chains, fan out and graph headers", () => {
    const chart = parseFlowchart("graph LR\n a --> b --> c & d")
    expect(chart?.direction).toBe("LR")
    expect(chart?.edges.map((edge) => `${edge.from}${edge.to}`)).toEqual(["ab", "bc", "bd"])
  })

  it("rejects other diagram types and broken lines", () => {
    expect(parseFlowchart("sequenceDiagram\n A->>B: hi")).toBeNull()
    expect(parseFlowchart("flowchart TD\n A[unclosed --> B")).toBeNull()
    expect(parseFlowchart("flowchart TD")).toBeNull()
  })
})

describe("layoutFlowchart", () => {
  it("ranks nodes below their parents even with a loop", () => {
    const chart = parseFlowchart(source)
    expect(chart && layerFlowchart(chart)).toEqual([["A"], ["B"], ["C"], ["D"], ["E"]])
  })

  it("never overlaps nodes and stays inside the canvas", () => {
    const chart = parseFlowchart("flowchart TD\n A --> B & C & D\n B & C & D --> E")
    if (!chart) throw new Error("expected a chart")
    for (const direction of ["TD", "LR"] as const) {
      const layout = layoutFlowchart(chart, direction)
      const spots = new Set(layout.nodes.map((node) => `${node.x}:${node.y}`))
      expect(spots.size).toBe(layout.nodes.length)
      expect(layout.nodes.every((node) => node.x >= 0 && node.y >= 0)).toBe(true)
      expect(layout.nodes.every((node) => node.x < layout.width && node.y < layout.height)).toBe(true)
    }
  })

  it("routes edges that skip a layer outside the node column", () => {
    const chart = parseFlowchart("flowchart TD\n A --> B --> C\n A -->|skip| C")
    if (!chart) throw new Error("expected a chart")
    const layout = layoutFlowchart(chart, "TD")
    const right = Math.max(...layout.nodes.map((node) => node.x + FLOW_NODE_WIDTH))
    const skip = layout.edges.find((edge) => edge.label === "skip")
    expect(skip?.labelX).toBeGreaterThan(right)
    expect(layout.width).toBeGreaterThan(skip?.labelX ?? 0)
  })
})
