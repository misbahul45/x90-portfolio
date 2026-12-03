import type { ZenoStreamEvent } from "#/lib/zeno/types"

export type ZenoStreamParser = (chunk: string) => ZenoStreamEvent[]

export function encodeEvent(event: ZenoStreamEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`
}

export function createStreamParser(): ZenoStreamParser {
  let buffer = ""
  return (chunk) => {
    buffer += chunk
    const frames = buffer.split("\n\n")
    buffer = frames.pop() ?? ""
    return frames.flatMap((frame) => {
      const line = frame.trim()
      if (!line.startsWith("data:")) return []
      try {
        return [JSON.parse(line.slice(5)) as ZenoStreamEvent]
      } catch {
        return []
      }
    })
  }
}
