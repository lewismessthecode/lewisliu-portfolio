import { useEffect, useState } from 'react'
import { findMatchingProject, parseGitHubUrl } from '../../lib/github-viewer'
import { useOs } from '../../os/kernel'
import { Markdown } from '../../os/ui/Markdown'

interface Repo {
  fullName: string
  description: string
  stars: number
  forks: number
  language: string | null
  homepage: string | null
  htmlUrl: string
  readme: string | null
}
interface User {
  login: string
  name: string | null
  bio: string | null
  repos: Array<{ name: string; description: string | null; stars: number; url: string }>
}

const cache = new Map<string, Repo | User>()

function decode(b64: string): string {
  const bin = atob(b64.replace(/\n/g, ''))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

/** Renders a GitHub repo or profile from the public API (github.com refuses to be framed). */
export default function GitHubPage({ url }: { readonly url: string }) {
  const os = useOs()
  const target = parseGitHubUrl(url)
  const key = target ? (target.kind === 'repo' ? `${target.owner}/${target.repo}` : target.owner).toLowerCase() : ''
  const [data, setData] = useState<Repo | User | null>(() => cache.get(key) ?? null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!target || cache.has(key)) {
      setData(cache.get(key) ?? null)
      return
    }
    let cancelled = false
    setData(null)
    setError(false)
    const api = 'https://api.github.com'
    const job =
      target.kind === 'repo'
        ? Promise.all([
            fetch(`${api}/repos/${target.owner}/${target.repo}`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
            fetch(`${api}/repos/${target.owner}/${target.repo}/readme`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
          ]).then(([repo, readme]): Repo => ({
            fullName: repo.full_name,
            description: repo.description ?? '',
            stars: repo.stargazers_count ?? 0,
            forks: repo.forks_count ?? 0,
            language: repo.language ?? null,
            homepage: repo.homepage || null,
            htmlUrl: repo.html_url,
            readme: readme?.content ? decode(readme.content).slice(0, 12000) : null,
          }))
        : Promise.all([
            fetch(`${api}/users/${target.owner}`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))),
            fetch(`${api}/users/${target.owner}/repos?sort=updated&per_page=12`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
          ]).then(([user, repos]): User => ({
            login: user.login,
            name: user.name ?? null,
            bio: user.bio ?? null,
            repos: (repos as Array<Record<string, unknown>>).map((r) => ({ name: String(r.name), description: (r.description as string) ?? null, stars: Number(r.stargazers_count ?? 0), url: String(r.html_url) })),
          }))
    job
      .then((value) => {
        cache.set(key, value)
        if (!cancelled) setData(value)
      })
      .catch(() => !cancelled && setError(true))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  if (!target) return null
  const local = target.kind === 'repo' ? findMatchingProject(os.data.projects, target.owner, target.repo) : undefined

  return (
    <div className="ie-doc ie-gh">
      <div className="ie-gh-banner">
        <b>GitHub</b> <span>— viewed through the Lewis 2000 offline gateway</span>
        <a href={url} target="_blank" rel="noopener noreferrer">
          Open original ↗
        </a>
      </div>
      {!data && !error && <p className="ie-gh-loading">Contacting api.github.com…</p>}
      {error && !local && <p>Could not reach GitHub right now (rate limited or offline).</p>}
      {data && 'fullName' in data && (
        <>
          <h1>{data.fullName}</h1>
          <p className="ie-lede">{data.description}</p>
          <table className="ie-facts">
            <tbody>
              <tr>
                <th>Stars</th>
                <td>★ {data.stars}</td>
                <th>Forks</th>
                <td>{data.forks}</td>
                <th>Language</th>
                <td>{data.language ?? '—'}</td>
              </tr>
            </tbody>
          </table>
          {data.homepage && (
            <p>
              Website:{' '}
              <a href={data.homepage} target="_blank" rel="noopener noreferrer">
                {data.homepage}
              </a>
            </p>
          )}
          <hr />
          <div className="ie-md">{data.readme ? <Markdown source={data.readme} /> : local ? <Markdown source={local.body} /> : <p>No README.</p>}</div>
        </>
      )}
      {error && local && (
        <>
          <h1>{local.title}</h1>
          <p className="ie-lede">{local.description}</p>
          <div className="ie-md">
            <Markdown source={local.body} />
          </div>
        </>
      )}
      {data && 'login' in data && (
        <>
          <h1>{data.name ?? data.login}</h1>
          {data.bio && <p className="ie-lede">{data.bio}</p>}
          <h2>Recently updated repositories</h2>
          <ul className="ie-gh-repos">
            {data.repos.map((r) => (
              <li key={r.name}>
                <a href={r.url} target="_blank" rel="noopener noreferrer">
                  {r.name}
                </a>{' '}
                <small>★ {r.stars}</small>
                {r.description && <div>{r.description}</div>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
