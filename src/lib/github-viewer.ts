import type { SiteData } from './site-types'

export type ParsedGitHubTarget =
  | { readonly kind: 'profile'; readonly owner: string }
  | { readonly kind: 'repo'; readonly owner: string; readonly repo: string }

export function parseGitHubUrl(rawUrl: string): ParsedGitHubTarget | null {
  try {
    const parsed = new URL(rawUrl)
    const host = parsed.hostname.toLowerCase()
    if (host !== 'github.com' && host !== 'www.github.com') return null
    const segments = parsed.pathname.split('/').filter(Boolean)
    if (segments.length === 0) return null
    const owner = segments[0]
    if (!owner || ['features', 'explore', 'topics', 'trending', 'login', 'signup', 'settings'].includes(owner.toLowerCase())) {
      return null
    }
    if (segments.length === 1) {
      return { kind: 'profile', owner }
    }
    const repo = segments[1].replace(/\.git$/, '')
    return { kind: 'repo', owner, repo }
  } catch {
    return null
  }
}

export function isKnownFrameBlockedHost(rawUrl: string): boolean {
  if (rawUrl === 'about:home' || rawUrl.startsWith('about:')) return false
  try {
    const host = new URL(rawUrl).hostname.toLowerCase()
    return (
      host === 'github.com' ||
      host === 'www.github.com' ||
      host === 'google.com' ||
      host === 'www.google.com' ||
      host === 'x.com' ||
      host === 'twitter.com'
    )
  } catch {
    return false
  }
}

export function findMatchingProject(
  projects: SiteData['projects'],
  owner: string,
  repo: string,
) {
  const needle = `${owner}/${repo}`.toLowerCase()
  return projects.find((p) => p.github?.toLowerCase().includes(needle))
}
