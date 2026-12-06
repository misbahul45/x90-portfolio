import { useQuery } from "@tanstack/react-query"
import { apiGet } from "#/lib/api-client"
import { topicKeys } from "#/lib/domain/query-keys"
import type { HashtagTarget, PublicTopics } from "#/lib/domain/topics"

export function usePublicTopics() {
  return useQuery({
    queryKey: topicKeys.all,
    queryFn: () => apiGet<PublicTopics>("/api/handlers/topics"),
  })
}

export function useHashtagTargets(slugs: string[]) {
  return useQuery({
    queryKey: topicKeys.references(slugs),
    queryFn: () => apiGet<Record<string, HashtagTarget>>("/api/handlers/topics/resolve", { slugs: slugs.join(",") }),
    enabled: slugs.length > 0,
  })
}
