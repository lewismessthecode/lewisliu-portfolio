/** Public site origin used for canonical URLs, Open Graph, and the sitemap. */
export const SITE_ORIGIN = 'https://lewisliu.space'

export const HOME_LEWIS_URL = 'lewis://home'

/** Map a browser path to the matching Internet Explorer lewis:// URL. */
export function lewisUrlFromPath(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/' || path === '/terminal') return HOME_LEWIS_URL
  const project = /^\/projects\/([\w-]+)$/.exec(path)
  if (project) return `lewis://projects/${project[1]}`
  return HOME_LEWIS_URL
}

/** Map an in-OS lewis:// URL to a shareable browser path, or null when the URL stays inside IE. */
export function pathFromLewisUrl(url: string): string | null {
  if (url === HOME_LEWIS_URL) return '/'
  if (url.startsWith('lewis://projects/')) {
    const slug = url.slice('lewis://projects/'.length).split(/[?#]/)[0]
    return slug ? `/projects/${slug}` : null
  }
  return null
}

/** Address-bar text shown inside the fake Internet Explorer chrome. */
export function displayLewisUrl(url: string): string {
  if (url === HOME_LEWIS_URL) return `${SITE_ORIGIN}/`
  if (url.startsWith('lewis://projects/')) return `${SITE_ORIGIN}/projects/${url.slice('lewis://projects/'.length)}`
  if (url === 'lewis://search') return 'http://search.lewisliu.space/'
  return url
}

/** Turn typed or clicked addresses into lewis:// URLs when they belong to this site. */
export function normalizeLewisInput(raw: string): string {
  const value = raw.trim()
  if (!value) return HOME_LEWIS_URL
  if (/^lewis:\/\//.test(value)) return value
  if (value === '/' || value === '') return HOME_LEWIS_URL
  const localProject = /^\/projects\/([\w-]+)(?:\.htm)?\/?$/.exec(value)
  if (localProject) return `lewis://projects/${localProject[1]}`
  const internal = /^(?:https?:\/\/)?(?:www\.)?lewisliu\.space\/?(.*)$/i.exec(value)
  if (internal) {
    const rest = internal[1].replace(/\/+$/, '')
    const project = /^projects\/([\w-]+)(?:\.htm)?$/.exec(rest)
    if (project) return `lewis://projects/${project[1]}`
    if (!rest) return HOME_LEWIS_URL
  }
  if (/^https?:\/\//i.test(value)) return value
  if (/^[\w-]+(\.[\w-]+)+/.test(value)) return `http://${value}`
  return `lewis://search?q=${encodeURIComponent(value)}`
}

export function absoluteUrl(path: string): string {
  return new URL(path, `${SITE_ORIGIN}/`).href
}
