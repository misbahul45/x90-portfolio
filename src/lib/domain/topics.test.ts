import { describe, expect, it } from "vitest"
import { matchHashtags, resolveHashtags } from "#/lib/domain/topics"
import type { HashtagTarget } from "#/lib/domain/topics"

describe("content hashtags", () => {
  it("normalizes user-written hashtags and leaves URL fragments intact", () => {
    const text = "See #Rag, #ProjectA and #Deep_Learning. Visit https://x90.example/docs/#rag or use C#."
    expect(matchHashtags(text).map(({ slug }) => slug)).toEqual(["rag", "projecta", "deep-learning"])
  })

  it("prefers exact targets and resolves compact slugs only when unique", () => {
    const targets: HashtagTarget[] = [
      { kind: "category", slug: "rag", title: "RAG" },
      { kind: "research", slug: "rag", title: "RAG paper" },
      { kind: "project", slug: "project-a", title: "Project A" },
      { kind: "project", slug: "project-b", title: "Project B" },
      { kind: "research", slug: "pro-ject-b", title: "Project B article" },
      { kind: "tag", slug: "parameters", title: "Parameters" },
    ]
    expect(resolveHashtags(["rag", "projecta", "projectb", "parameters", "missing"], targets)).toEqual({
      rag: targets[0],
      projecta: targets[2],
      parameters: targets[5],
    })
  })
})
