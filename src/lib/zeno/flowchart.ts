export type FlowDirection = "TD" | "LR"

export type FlowShape = "box" | "round" | "decision"

export type FlowNode = { id: string; label: string; shape: FlowShape }

export type FlowEdge = { from: string; to: string; label: string | null; dashed: boolean }

export type Flowchart = { direction: FlowDirection; nodes: FlowNode[]; edges: FlowEdge[] }

const MAX_NODES = 40
const MAX_EDGES = 60

const IGNORED = /^(subgraph\b|end$|style\b|classDef\b|class\b|linkStyle\b|click\b|direction\b|%%)/

const SHAPES: Array<{ open: string; close: string; shape: FlowShape }> = [
  { open: "((", close: "))", shape: "round" },
  { open: "([", close: "])", shape: "round" },
  { open: "[[", close: "]]", shape: "box" },
  { open: "[(", close: ")]", shape: "box" },
  { open: "{{", close: "}}", shape: "decision" },
  { open: "[", close: "]", shape: "box" },
  { open: "(", close: ")", shape: "round" },
  { open: "{", close: "}", shape: "decision" },
  { open: ">", close: "]", shape: "box" },
]

type Cursor = { line: string; at: number }

type NodeRef = { id: string; label: string | null; shape: FlowShape }

type Link = { label: string | null; dashed: boolean }

function skipSpace(cursor: Cursor): void {
  while (cursor.line[cursor.at] === " " || cursor.line[cursor.at] === "\t") cursor.at += 1
}

function take(cursor: Cursor, pattern: RegExp): RegExpExecArray | null {
  const match = pattern.exec(cursor.line.slice(cursor.at))
  if (match) cursor.at += match[0].length
  return match
}

function cleanLabel(raw: string): string {
  return raw
    .trim()
    .replace(/^"([\s\S]*)"$/, "$1")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/[*_`]/g, "")
    .trim()
}

function readNode(cursor: Cursor): NodeRef | null {
  skipSpace(cursor)
  const id = take(cursor, /^[\p{L}\p{N}_]+/u)?.[0]
  if (!id) return null
  let label: string | null = null
  let shape: FlowShape = "box"
  const opening = SHAPES.find((entry) => cursor.line.startsWith(entry.open, cursor.at))
  if (opening) {
    const start = cursor.at + opening.open.length
    const quoted = /^\s*"[^"]*"/.exec(cursor.line.slice(start))
    const end = cursor.line.indexOf(opening.close, start + (quoted?.[0].length ?? 0))
    if (end === -1) return null
    label = cleanLabel(cursor.line.slice(start, end))
    shape = opening.shape
    cursor.at = end + opening.close.length
  }
  take(cursor, /^:::[\w-]+/)
  return { id, label, shape }
}

function readLink(cursor: Cursor): Link | null {
  skipSpace(cursor)
  const dashedText = take(cursor, /^-\.\s+([^|]+?)\s+\.->/)
  if (dashedText) return { label: cleanLabel(dashedText[1]), dashed: true }
  const inlineText = take(cursor, /^(?:--|==)\s+([^|>-][^|>]*?)\s+(?:-->|==>|---)/)
  if (inlineText) return { label: cleanLabel(inlineText[1]), dashed: false }
  const arrow = take(cursor, /^(?:-\.->|-\.-|<?-{2,}>|<?={2,}>|-{3,}|={3,}|--[ox])/)
  if (!arrow) return null
  skipSpace(cursor)
  const piped = take(cursor, /^\|([^|]*)\|/)
  return { label: piped ? cleanLabel(piped[1]) || null : null, dashed: arrow[0].includes(".") }
}

function readGroup(cursor: Cursor): NodeRef[] | null {
  const group: NodeRef[] = []
  do {
    const node = readNode(cursor)
    if (!node) return null
    group.push(node)
    skipSpace(cursor)
  } while (take(cursor, /^&/))
  return group
}

export function parseFlowchart(source: string): Flowchart | null {
  const lines = source
    .split(/\n|;/)
    .map((line) => line.trim())
    .filter(Boolean)
  const header = /^(?:flowchart|graph)\s+(TD|TB|BT|LR|RL)\b/i.exec(lines[0] ?? "")
  if (!header) return null
  const direction: FlowDirection = /LR|RL/i.test(header[1]) ? "LR" : "TD"
  const nodes = new Map<string, FlowNode>()
  const edges: FlowEdge[] = []

  const register = (ref: NodeRef): void => {
    const known = nodes.get(ref.id)
    if (!known) {
      nodes.set(ref.id, { id: ref.id, label: ref.label || ref.id, shape: ref.shape })
    } else if (ref.label) {
      nodes.set(ref.id, { id: ref.id, label: ref.label, shape: ref.shape })
    }
  }

  for (const line of lines.slice(1)) {
    if (IGNORED.test(line)) continue
    const cursor: Cursor = { line, at: 0 }
    let from = readGroup(cursor)
    if (!from) return null
    from.forEach(register)
    while (cursor.at < cursor.line.length) {
      const link = readLink(cursor)
      if (!link) return null
      const to = readGroup(cursor)
      if (!to) return null
      to.forEach(register)
      for (const source of from) {
        for (const target of to) {
          edges.push({ from: source.id, to: target.id, label: link.label, dashed: link.dashed })
        }
      }
      from = to
    }
  }

  if (nodes.size === 0 || nodes.size > MAX_NODES || edges.length > MAX_EDGES) return null
  return { direction, nodes: [...nodes.values()], edges }
}

export const FLOW_NODE_WIDTH = 164
export const FLOW_NODE_HEIGHT = 48
const GAP_ALONG = 36
const GAP_ACROSS = 20
const PADDING = 4
const LANE_OFFSET = 24
const LANE_ROOM = 48
const CORNER = 8

export type PlacedNode = FlowNode & { x: number; y: number }

export type PlacedEdge = {
  key: string
  path: string
  label: string | null
  labelX: number
  labelY: number
  dashed: boolean
}

export type FlowLayout = { width: number; height: number; nodes: PlacedNode[]; edges: PlacedEdge[] }

function findBackEdges(chart: Flowchart): Set<FlowEdge> {
  const back = new Set<FlowEdge>()
  const state = new Map<string, "open" | "closed">()
  const visit = (id: string): void => {
    state.set(id, "open")
    for (const edge of chart.edges) {
      if (edge.from !== id) continue
      const seen = state.get(edge.to)
      if (seen === "open") back.add(edge)
      else if (!seen) visit(edge.to)
    }
    state.set(id, "closed")
  }
  for (const node of chart.nodes) if (!state.has(node.id)) visit(node.id)
  return back
}

export function layerFlowchart(chart: Flowchart): string[][] {
  const back = findBackEdges(chart)
  const forward = chart.edges.filter((edge) => !back.has(edge))
  const rank = new Map(chart.nodes.map((node) => [node.id, 0]))
  for (let pass = 0; pass < chart.nodes.length; pass += 1) {
    let changed = false
    for (const edge of forward) {
      const next = (rank.get(edge.from) ?? 0) + 1
      if (next > (rank.get(edge.to) ?? 0)) {
        rank.set(edge.to, next)
        changed = true
      }
    }
    if (!changed) break
  }
  const layers: string[][] = []
  for (const node of chart.nodes) {
    const level = rank.get(node.id) ?? 0
    layers[level] = [...(layers[level] ?? []), node.id]
  }
  const compact = layers.filter(Boolean)
  for (let index = 1; index < compact.length; index += 1) {
    const above = compact[index - 1]
    const weight = (id: string): number => {
      const parents = forward.filter((edge) => edge.to === id).map((edge) => above.indexOf(edge.from))
      const placed = parents.filter((position) => position >= 0)
      return placed.length > 0 ? placed.reduce((sum, value) => sum + value, 0) / placed.length : above.length
    }
    compact[index] = [...compact[index]].sort((a, b) => weight(a) - weight(b))
  }
  return compact
}

export function layoutFlowchart(chart: Flowchart, direction: FlowDirection): FlowLayout {
  const layers = layerFlowchart(chart)
  const horizontal = direction === "LR"
  const along = horizontal ? FLOW_NODE_WIDTH : FLOW_NODE_HEIGHT
  const across = horizontal ? FLOW_NODE_HEIGHT : FLOW_NODE_WIDTH
  const widest = Math.max(...layers.map((layer) => layer.length))
  const acrossSize = widest * across + (widest - 1) * GAP_ACROSS
  const alongSize = layers.length * along + (layers.length - 1) * GAP_ALONG

  const position = new Map<string, { x: number; y: number; level: number }>()
  layers.forEach((layer, level) => {
    const span = layer.length * across + (layer.length - 1) * GAP_ACROSS
    const start = PADDING + (acrossSize - span) / 2
    layer.forEach((id, index) => {
      const crossAt = start + index * (across + GAP_ACROSS)
      const alongAt = PADDING + level * (along + GAP_ALONG)
      position.set(id, horizontal ? { x: alongAt, y: crossAt, level } : { x: crossAt, y: alongAt, level })
    })
  })

  let detours = false
  const lane = PADDING + acrossSize + LANE_OFFSET
  const edges = chart.edges.map((edge, index): PlacedEdge => {
    const a = position.get(edge.from) ?? { x: 0, y: 0, level: 0 }
    const b = position.get(edge.to) ?? { x: 0, y: 0, level: 0 }
    const base = { key: `${edge.from}-${edge.to}-${index}`, label: edge.label, dashed: edge.dashed }
    const adjacent = b.level === a.level + 1
    if (!adjacent) detours = true
    const turn = b.level > a.level ? CORNER : -CORNER
    if (horizontal) {
      if (adjacent) {
        const sx = a.x + FLOW_NODE_WIDTH
        const sy = a.y + FLOW_NODE_HEIGHT / 2
        const tx = b.x
        const ty = b.y + FLOW_NODE_HEIGHT / 2
        const mid = (sx + tx) / 2
        return { ...base, path: `M ${sx} ${sy} C ${mid} ${sy}, ${mid} ${ty}, ${tx} ${ty}`, labelX: mid, labelY: (sy + ty) / 2 }
      }
      const sx = a.x + FLOW_NODE_WIDTH / 2
      const tx = b.x + FLOW_NODE_WIDTH / 2 + (a.level === b.level ? CORNER * 3 : 0)
      const path = `M ${sx} ${a.y + FLOW_NODE_HEIGHT} V ${lane - CORNER} Q ${sx} ${lane} ${sx + turn} ${lane} H ${tx - turn} Q ${tx} ${lane} ${tx} ${lane - CORNER} V ${b.y + FLOW_NODE_HEIGHT}`
      return { ...base, path, labelX: (sx + tx) / 2, labelY: lane }
    }
    if (adjacent) {
      const sx = a.x + FLOW_NODE_WIDTH / 2
      const sy = a.y + FLOW_NODE_HEIGHT
      const tx = b.x + FLOW_NODE_WIDTH / 2
      const ty = b.y
      const mid = (sy + ty) / 2
      return { ...base, path: `M ${sx} ${sy} C ${sx} ${mid}, ${tx} ${mid}, ${tx} ${ty}`, labelX: (sx + tx) / 2, labelY: mid }
    }
    const sy = a.y + FLOW_NODE_HEIGHT / 2
    const ty = b.y + FLOW_NODE_HEIGHT / 2 + (a.level === b.level ? CORNER * 2 : 0)
    const path = `M ${a.x + FLOW_NODE_WIDTH} ${sy} H ${lane - CORNER} Q ${lane} ${sy} ${lane} ${sy + turn} V ${ty - turn} Q ${lane} ${ty} ${lane - CORNER} ${ty} H ${b.x + FLOW_NODE_WIDTH}`
    return { ...base, path, labelX: lane, labelY: (sy + ty) / 2 }
  })

  const room = detours ? LANE_ROOM : 0
  const width = (horizontal ? alongSize : acrossSize + room) + PADDING * 2
  const height = (horizontal ? acrossSize + room : alongSize) + PADDING * 2
  const nodes = chart.nodes.map((node) => {
    const at = position.get(node.id) ?? { x: 0, y: 0 }
    return { ...node, x: at.x, y: at.y }
  })
  return { width, height, nodes, edges }
}
