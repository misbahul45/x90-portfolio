import type { MouseEvent, ReactNode } from "react"
import { Link } from "@tanstack/react-router"

const ANCHOR_RETRY_MS = 120
const ANCHOR_ATTEMPTS = 30

export function revealAnchor(hash: string, attempt = 0): void {
  window.setTimeout(() => {
    const target = document.getElementById(hash)
    if (target) {
      target.scrollIntoView({ block: "start" })
    } else if (attempt < ANCHOR_ATTEMPTS) {
      revealAnchor(hash, attempt + 1)
    }
  }, ANCHOR_RETRY_MS)
}

export function ZenoSourceLink({
  url,
  className,
  onNavigate,
  children,
}: {
  url: string
  className?: string
  onNavigate: () => void
  children: ReactNode
}) {
  if (/^https?:\/\//.test(url)) {
    return (
      <a href={url} target="_blank" rel="noreferrer noopener" className={className}>
        {children}
      </a>
    )
  }

  const [path, hash] = url.split("#")
  const [section, slug] = path.split("/").filter(Boolean)

  function handleClick(event: MouseEvent): void {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
    onNavigate()
    if (hash) revealAnchor(hash)
  }

  const shared = { className, hash, onClick: handleClick }

  if (section === "projects" && slug) {
    return (
      <Link {...shared} to="/projects/$slug" params={{ slug }}>
        {children}
      </Link>
    )
  }
  if (section === "research" && slug) {
    return (
      <Link {...shared} to="/research/$slug" params={{ slug }}>
        {children}
      </Link>
    )
  }
  if (section === "about") {
    return (
      <Link {...shared} to="/about">
        {children}
      </Link>
    )
  }
  return (
    <Link {...shared} to="/">
      {children}
    </Link>
  )
}
