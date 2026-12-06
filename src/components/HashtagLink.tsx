import { Link } from "@tanstack/react-router"
import { matchHashtags } from "#/lib/domain/topics"
import type { HashtagTarget } from "#/lib/domain/topics"
import type { ReactNode } from "react"

const linkClass = "text-[var(--lab-orange)] underline decoration-current/35 underline-offset-4 hover:decoration-current focus-visible:decoration-2"

export type HashtagSection = "research" | "projects"
export type HashtagLinks = { section: HashtagSection; targets: Record<string, HashtagTarget> }

export function HashtagLink({
  target,
  section,
  children,
  preview = false,
}: {
  target: HashtagTarget
  section: HashtagSection
  children: ReactNode
  preview?: boolean
}) {
  const props = { className: linkClass, target: preview ? "_blank" : undefined, rel: preview ? "noopener noreferrer" : undefined }
  if (target.kind === "project") {
    return <Link {...props} to="/projects/$slug" params={{ slug: target.slug }}>{children}</Link>
  }
  if (target.kind === "research") {
    return <Link {...props} to="/research/$slug" params={{ slug: target.slug }}>{children}</Link>
  }
  if (target.kind === "tag") {
    return <Link {...props} to="/research" search={{ tag: target.slug }} hash="research-results">{children}</Link>
  }
  const search = { category: target.slug }
  return section === "projects"
    ? <Link {...props} to="/projects" search={search} hash="project-results">{children}</Link>
    : <Link {...props} to="/research" search={search} hash="research-results">{children}</Link>
}

export function HashtagText({ text, links }: { text: string; links?: HashtagLinks }): ReactNode {
  if (!links) return text
  const parts: ReactNode[] = []
  let offset = 0
  for (const { slug, index, label } of matchHashtags(text)) {
    const target = Object.hasOwn(links.targets, slug) ? links.targets[slug] : undefined
    if (!target) continue
    parts.push(text.slice(offset, index))
    parts.push(<HashtagLink key={index} target={target} section={links.section}>{label}</HashtagLink>)
    offset = index + label.length
  }
  return parts.length ? [...parts, text.slice(offset)] : text
}
