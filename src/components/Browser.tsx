import { useEffect, useState } from 'react'
import type { SiteData } from '../lib/commands'
import { findMatchingProject, isKnownFrameBlockedHost, parseGitHubUrl, type ParsedGitHubTarget } from '../lib/github-viewer'

const HOME = 'about:home'

type RepoSnapshot = {
  readonly fullName: string
  readonly description: string
  readonly stars: number
  readonly forks: number
  readonly language: string | null
  readonly license: string | null
  readonly topics: readonly string[]
  readonly homepage: string | null
  readonly htmlUrl: string
  readonly readme: string | null
}

type ProfileSnapshot = {
  readonly login: string
  readonly name: string | null
  readonly bio: string | null
  readonly followers: number
  readonly publicRepos: number
  readonly htmlUrl: string
  readonly repos: ReadonlyArray<{
    readonly name: string
    readonly description: string | null
    readonly stars: number
    readonly language: string | null
    readonly htmlUrl: string
  }>
}

const repoCache = new Map<string, RepoSnapshot>()
const profileCache = new Map<string, ProfileSnapshot>()

function decodeBase64Utf8(base64: string): string {
  const clean = base64.replace(/\s+/g, '')
  const binary = atob(clean)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder('utf-8').decode(bytes)
}

function GitHubRetroView({
  target,
  rawUrl,
  data,
  onNavigate,
}: {
  readonly target: ParsedGitHubTarget
  readonly rawUrl: string
  readonly data: SiteData
  readonly onNavigate: (url: string) => void
}) {
  const [loading, setLoading] = useState(true)
  const [repoInfo, setRepoInfo] = useState<RepoSnapshot | null>(null)
  const [profileInfo, setProfileInfo] = useState<ProfileSnapshot | null>(null)
  const [apiError, setApiError] = useState(false)

  const localMatch =
    target.kind === 'repo' ? findMatchingProject(data.projects, target.owner, target.repo) : undefined

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setApiError(false)

    if (target.kind === 'repo') {
      const key = `${target.owner}/${target.repo}`.toLowerCase()
      const cached = repoCache.get(key)
      if (cached) {
        setRepoInfo(cached)
        setProfileInfo(null)
        setLoading(false)
        return
      }

      Promise.all([
        fetch(`https://api.github.com/repos/${target.owner}/${target.repo}`).then((r) =>
          r.ok ? r.json() : Promise.reject(new Error('repo')),
        ),
        fetch(`https://api.github.com/repos/${target.owner}/${target.repo}/readme`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ])
        .then(([repoJson, readmeJson]) => {
          if (cancelled) return
          const readme =
            readmeJson && typeof readmeJson.content === 'string'
              ? decodeBase64Utf8(readmeJson.content).slice(0, 4000)
              : null
          const snap: RepoSnapshot = {
            fullName: repoJson.full_name ?? `${target.owner}/${target.repo}`,
            description: repoJson.description ?? localMatch?.description ?? '',
            stars: Number(repoJson.stargazers_count ?? 0),
            forks: Number(repoJson.forks_count ?? 0),
            language: repoJson.language ?? null,
            license: repoJson.license?.spdx_id ?? null,
            topics: Array.isArray(repoJson.topics) ? repoJson.topics.slice(0, 8) : [],
            homepage: repoJson.homepage || localMatch?.demo || null,
            htmlUrl: repoJson.html_url ?? rawUrl,
            readme,
          }
          repoCache.set(key, snap)
          setRepoInfo(snap)
          setProfileInfo(null)
          setLoading(false)
        })
        .catch(() => {
          if (cancelled) return
          setApiError(true)
          setLoading(false)
        })
    } else {
      const key = target.owner.toLowerCase()
      const cached = profileCache.get(key)
      if (cached) {
        setProfileInfo(cached)
        setRepoInfo(null)
        setLoading(false)
        return
      }

      Promise.all([
        fetch(`https://api.github.com/users/${target.owner}`).then((r) =>
          r.ok ? r.json() : Promise.reject(new Error('user')),
        ),
        fetch(`https://api.github.com/users/${target.owner}/repos?sort=updated&per_page=8`)
          .then((r) => (r.ok ? r.json() : []))
          .catch(() => []),
      ])
        .then(([userJson, reposJson]) => {
          if (cancelled) return
          const snap: ProfileSnapshot = {
            login: userJson.login ?? target.owner,
            name: userJson.name ?? null,
            bio: userJson.bio ?? null,
            followers: Number(userJson.followers ?? 0),
            publicRepos: Number(userJson.public_repos ?? 0),
            htmlUrl: userJson.html_url ?? rawUrl,
            repos: Array.isArray(reposJson)
              ? reposJson.map((r) => ({
                  name: String(r.name ?? ''),
                  description: r.description ?? null,
                  stars: Number(r.stargazers_count ?? 0),
                  language: r.language ?? null,
                  htmlUrl: String(r.html_url ?? ''),
                }))
              : [],
          }
          profileCache.set(key, snap)
          setProfileInfo(snap)
          setRepoInfo(null)
          setLoading(false)
        })
        .catch(() => {
          if (cancelled) return
          setApiError(true)
          setLoading(false)
        })
    }

    return () => {
      cancelled = true
    }
  }, [target, rawUrl, localMatch])

  return (
    <div className="ie-retro-page">
      <div className="ie-gh-banner">
        <div>
          <strong>GitHub Retro Viewer</strong>
          <span> · GitHub blocks iframe embedding; rendered locally via GitHub API</span>
        </div>
        <a href={rawUrl} target="_blank" rel="noopener noreferrer">
          Open on GitHub ↗
        </a>
      </div>

      {target.kind === 'repo' ? (
        <article className="ie-gh-card">
          <h2>{repoInfo?.fullName ?? `${target.owner}/${target.repo}`}</h2>
          <p className="ie-gh-desc">
            {repoInfo?.description || localMatch?.description || 'Open-source repository'}
          </p>

          <div className="ie-gh-meta">
            {repoInfo && <span>★ {repoInfo.stars}</span>}
            {repoInfo && <span>⑂ {repoInfo.forks}</span>}
            {repoInfo?.language && <span>{repoInfo.language}</span>}
            {repoInfo?.license && repoInfo.license !== 'NOASSERTION' && <span>{repoInfo.license}</span>}
            {(repoInfo?.topics.length ? repoInfo.topics : localMatch?.tags ?? []).map((tag) => (
              <span key={tag} className="ie-gh-tag">
                #{tag}
              </span>
            ))}
          </div>

          {(repoInfo?.homepage || localMatch?.demo) && (
            <div className="ie-gh-actions">
              <button
                type="button"
                className="retro-button"
                onClick={() => onNavigate(repoInfo?.homepage || localMatch?.demo || '')}
              >
                Preview Live Demo
              </button>
              <a
                className="retro-button browser-external"
                href={repoInfo?.homepage || localMatch?.demo || '#'}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Demo in New Tab ↗
              </a>
            </div>
          )}

          {loading && <p className="ie-gh-loading">Fetching repository metadata &amp; README…</p>}

          {!loading && repoInfo?.readme && (
            <section className="ie-gh-readme">
              <h3>README.md</h3>
              <pre>{repoInfo.readme}</pre>
            </section>
          )}

          {!loading && !repoInfo?.readme && localMatch?.body && (
            <section className="ie-gh-readme">
              <h3>Project Overview</h3>
              <pre>{localMatch.body}</pre>
            </section>
          )}

          {apiError && !localMatch && (
            <p className="ie-gh-note">
              Could not reach GitHub API (offline or rate-limited). Use &ldquo;Open on GitHub ↗&rdquo; above to view directly.
            </p>
          )}
        </article>
      ) : (
        <article className="ie-gh-card">
          <h2>
            {profileInfo?.name ? `${profileInfo.name} (@${profileInfo.login})` : `@${target.owner}`}
          </h2>
          {profileInfo?.bio && <p className="ie-gh-desc">{profileInfo.bio}</p>}
          {profileInfo && (
            <div className="ie-gh-meta">
              <span>{profileInfo.publicRepos} public repos</span>
              <span>{profileInfo.followers} followers</span>
            </div>
          )}
          {loading && <p className="ie-gh-loading">Loading repositories…</p>}
          <ul className="ie-gh-repo-list">
            {(profileInfo?.repos.length
              ? profileInfo.repos
              : data.projects
                  .filter((p) => p.github)
                  .map((p) => ({
                    name: p.title,
                    description: p.description,
                    stars: null as number | null,
                    language: p.tags[0] ?? null,
                    htmlUrl: p.github!,
                  }))
            ).map((repo) => (
              <li key={repo.htmlUrl}>
                <button type="button" onClick={() => onNavigate(repo.htmlUrl)}>
                  <strong>{repo.name}</strong>
                  {repo.language && <span> [{repo.language}]</span>}
                  {typeof repo.stars === 'number' && <span> ★ {repo.stars}</span>}
                </button>
                {repo.description && <p>{repo.description}</p>}
              </li>
            ))}
          </ul>
        </article>
      )}
    </div>
  )
}

export default function Browser({
  target,
  data,
}: {
  readonly target: { readonly url: string; readonly sequence: number } | null
  readonly data: SiteData
}) {
  const [history, setHistory] = useState({ pages: [HOME], index: 0 })
  const url = history.pages[history.index]
  const [address, setAddress] = useState('https://www.google.com/')
  const [reload, setReload] = useState(0)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (!target) return
    setHistory((current) => ({
      pages: [...current.pages.slice(0, current.index + 1), target.url],
      index: current.index + 1,
    }))
    setAddress(target.url)
    setError('')
  }, [target])

  function visit(input: string) {
    const text = input.trim()
    try {
      if (!text) throw new Error()
      if (text === HOME) {
        setHistory({ pages: [...history.pages.slice(0, history.index + 1), HOME], index: history.index + 1 })
        setAddress('https://www.google.com/')
        setError('')
        return
      }
      const parsed = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`)
      if (
        !['https:', 'http:'].includes(parsed.protocol) ||
        parsed.origin === location.origin ||
        parsed.username ||
        parsed.password
      ) {
        throw new Error()
      }
      if (parsed.href !== url) {
        setHistory({
          pages: [...history.pages.slice(0, history.index + 1), parsed.href],
          index: history.index + 1,
        })
      } else {
        setReload((value) => value + 1)
      }
      setAddress(parsed.href)
      setError('')
    } catch {
      setError('Enter an external HTTP or HTTPS address.')
    }
  }

  function move(index: number) {
    setHistory({ ...history, index })
    setAddress(history.pages[index] === HOME ? 'https://www.google.com/' : history.pages[index])
    setError('')
  }

  function handleSearch(query: string) {
    const trimmed = query.trim()
    if (!trimmed) return
    setSearchQuery(trimmed)
    window.open(`https://www.google.com/search?q=${encodeURIComponent(trimmed)}`, '_blank', 'noopener,noreferrer')
  }

  const githubTarget = url !== HOME ? parseGitHubUrl(url) : null
  const blockedNonGitHub = url !== HOME && !githubTarget && isKnownFrameBlockedHost(url)

  const localMatches = searchQuery
    ? data.projects.filter((p) =>
        `${p.title} ${p.description} ${p.tags.join(' ')} ${p.body}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase()),
      )
    : []

  return (
    <div className="inside-browser">
      <div className="browser-toolbar">
        <button className="retro-button" type="button" disabled={history.index === 0} onClick={() => move(history.index - 1)}>
          ← Back
        </button>
        <button
          className="retro-button"
          type="button"
          disabled={history.index === history.pages.length - 1}
          onClick={() => move(history.index + 1)}
        >
          Forward →
        </button>
        <button className="retro-button" type="button" onClick={() => setReload((value) => value + 1)}>
          Refresh
        </button>
        <button
          className="retro-button"
          type="button"
          onClick={() => {
            setSearchQuery('')
            visit(HOME)
          }}
        >
          Home
        </button>
      </div>

      <form
        className="browser-address"
        onSubmit={(event) => {
          event.preventDefault()
          visit(address)
        }}
      >
        <label htmlFor="browser-address">Address</label>
        <input
          id="browser-address"
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          value={address}
          onChange={(event) => setAddress(event.target.value)}
        />
        <button className="retro-button" type="submit">
          Go
        </button>
        <a
          className="retro-button browser-external"
          href={url === HOME ? 'https://www.google.com/' : url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open in browser ↗
        </a>
      </form>

      <div className="browser-bookmarks" role="navigation" aria-label="Bookmarks">
        <span>Links:</span>
        <button type="button" onClick={() => visit('https://bioinfoflow.com/')}>
          BioinfoFlow
        </button>
        <button type="button" onClick={() => visit(`https://github.com/${data.contact.github}`)}>
          GitHub
        </button>
        <button type="button" onClick={() => visit(`https://github.com/${data.contact.github}/trove`)}>
          Trove
        </button>
        <button type="button" onClick={() => visit(`https://github.com/${data.contact.github}/loadout`)}>
          Loadout
        </button>
        <button type="button" onClick={() => visit('https://joootion.vercel.app/demo')}>
          Jotion Live
        </button>
      </div>

      {error && (
        <p className="browser-error" role="alert">
          {error}
        </p>
      )}

      {url === HOME ? (
        <div className="google-home">
          <div className="google-wordmark" aria-label="Google">
            <span>G</span>
            <span>o</span>
            <span>o</span>
            <span>g</span>
            <span>l</span>
            <span>e</span>
            <sup>™</sup>
          </div>
          <p>Search the web (opens in new tab) or Lewis&apos;s projects:</p>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const formData = new FormData(event.currentTarget)
              handleSearch(String(formData.get('q') ?? ''))
            }}
          >
            <input name="q" aria-label="Search Google" placeholder="Try: BioinfoFlow, Rust, LLM..." required />
            <div>
              <button type="submit">Google Search</button>
            </div>
          </form>
          {searchQuery && (
            <div className="ie-local-results">
              <p>
                Opened Google Search for <strong>{searchQuery}</strong> in a new tab.
                {localMatches.length > 0 ? ' Matching portfolio projects:' : ''}
              </p>
              {localMatches.map((p) => (
                <div key={p.title} className="ie-local-hit">
                  <button type="button" onClick={() => visit(p.demo ?? p.github ?? HOME)}>
                    {p.title}
                  </button>
                  <span> — {p.description}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : githubTarget ? (
        <GitHubRetroView target={githubTarget} rawUrl={url} data={data} onNavigate={visit} />
      ) : blockedNonGitHub ? (
        <div className="ie-retro-page">
          <article className="ie-gh-card">
            <h2>External Site Protected Against Framing</h2>
            <p className="ie-gh-desc">
              <code>{url}</code> sets <code>X-Frame-Options</code> / CSP headers that prevent embedding inside an iframe.
            </p>
            <div className="ie-gh-actions">
              <a className="retro-button browser-external" href={url} target="_blank" rel="noopener noreferrer">
                Open {new URL(url).hostname} in New Tab ↗
              </a>
              <button type="button" className="retro-button" onClick={() => visit(HOME)}>
                Return Home
              </button>
            </div>
          </article>
        </div>
      ) : (
        <iframe
          key={`${history.index}:${url}:${reload}`}
          src={url}
          title="Page in Internet Explorer"
          sandbox="allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts allow-storage-access-by-user-activation"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}

      <div className="browser-status">
        GitHub repositories render via Retro Viewer; use &ldquo;Open in browser ↗&rdquo; for full external sites.
      </div>
    </div>
  )
}
