import { useSyncExternalStore } from "react"
import { isIntroDone, subscribeIntro } from "#/lib/intro/intro-state"

export function useIntroDone(): boolean {
  return useSyncExternalStore(subscribeIntro, isIntroDone, () => false)
}
