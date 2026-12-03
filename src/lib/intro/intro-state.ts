export const INTRO_STORAGE_KEY = "x90-intro"
export const INTRO_ATTRIBUTE = "data-intro"
export const INTRO_LIVE_ATTRIBUTE = "data-intro-live"
export const INTRO_FAILSAFE_MS = 6000

export const INTRO_INIT_SCRIPT = `(function(){var r=document.documentElement;try{var forced=location.search.indexOf("intro=1")>-1;var off=location.pathname.indexOf("/admin")===0||window.matchMedia("(prefers-reduced-motion: reduce)").matches;var seen=false;try{seen=sessionStorage.getItem(${JSON.stringify(INTRO_STORAGE_KEY)})==="1"}catch(e){}var play=!off&&(forced||!seen);r.setAttribute(${JSON.stringify(INTRO_ATTRIBUTE)},play?"play":"skip");if(play)setTimeout(function(){if(!r.hasAttribute(${JSON.stringify(INTRO_LIVE_ATTRIBUTE)}))r.setAttribute(${JSON.stringify(INTRO_ATTRIBUTE)},"skip")},${INTRO_FAILSAFE_MS})}catch(e){r.setAttribute(${JSON.stringify(INTRO_ATTRIBUTE)},"skip")}})();`

let finished = false
const listeners = new Set<() => void>()

export function hasIntroFinished(): boolean {
  return finished
}

export function isIntroDone(): boolean {
  if (finished) return true
  return typeof document !== "undefined" && document.documentElement.getAttribute(INTRO_ATTRIBUTE) === "skip"
}

export function subscribeIntro(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function rememberIntro(): boolean {
  try {
    sessionStorage.setItem(INTRO_STORAGE_KEY, "1")
    return true
  } catch {
    return false
  }
}

export function markIntroDone(): void {
  if (finished) return
  finished = true
  const root = document.documentElement
  if (root.getAttribute(INTRO_ATTRIBUTE) === "play") root.setAttribute(INTRO_ATTRIBUTE, "done")
  rememberIntro()
  listeners.forEach((listener) => listener())
}
