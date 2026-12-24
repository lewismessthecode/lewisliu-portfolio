import { useEffect, useRef, useState, type ReactNode } from 'react'
import { isKnownFrameBlockedHost, parseGitHubUrl } from '../../lib/github-viewer'
import { profile } from '../../lib/profile'
import { displayLewisUrl, HOME_LEWIS_URL, lewisUrlFromPath, normalizeLewisInput, pathFromLewisUrl } from '../../lib/site-routes'
import { projectSlug } from '../../os/fs/tree'
import { iconSrc } from '../../os/icons/icons'
import { useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import { Markdown } from '../../os/ui/Markdown'
import GitHubPage from './GitHubPage'
import GoogleHome from './GoogleHome'
import { useSettings } from '../../os/kernel'
import './iexplore.css'

const HOME = HOME_LEWIS_URL

function pageTitle(url: string, os: ReturnType<typeof useOs>): string {
  if (url === HOME) return `${profile.name}'s Home Page`
  if (url.startsWith('lewis://projects/')) {
    const slug = url.slice('lewis://projects/'.length)
    return os.data.projects.find((p) => projectSlug(p.title) === slug)?.title ?? 'Project'
  }
  if (url === 'lewis://search') return 'Lewis Search'
  return url.replace(/^https?:\/\//, '')
}

function displayUrl(url: string): string {
  return displayLewisUrl(url)
}

function normalizeInput(raw: string): string {
  return normalizeLewisInput(raw)
}

function currentBrowserPath() {
  return window.location.pathname.replace(/\/+$/, '') || '/'
}

function canSyncBrowserPath() {
  const path = currentBrowserPath()
  return path === '/' || path.startsWith('/projects/')
}

function syncBrowserPath(url: string, mode: 'push' | 'replace') {
  const path = pathFromLewisUrl(url)
  if (!path || typeof window === 'undefined' || !canSyncBrowserPath()) return
  if (currentBrowserPath() === path) return
  if (mode === 'replace') window.history.replaceState({ lewis: url }, '', path)
  else window.history.pushState({ lewis: url }, '', path)
}

export default function IExplore({ win, active }: AppProps) {
  const os = useOs()
  const start = typeof win.props.url === 'string' ? win.props.url : os.settings.getState().homePage || HOME
  const [history, setHistory] = useState<string[]>([start])
  const [at, setAt] = useState(0)
  const [address, setAddress] = useState(displayUrl(start))
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)
  const [status, setStatus] = useState('Done')
  const contentRef = useRef<HTMLDivElement>(null)
  const url = history[at]
  const homePage = useSettings((s) => s.homePage)

  const navigate = (next: string) => {
    if (next === url) {
      setReload((r) => r + 1)
      return
    }
    setHistory((h) => [...h.slice(0, at + 1), next])
    setAt((a) => a + 1)
    syncBrowserPath(next, 'push')
  }

  const travel = (delta: number) => {
    const nextAt = at + delta
    const next = history[nextAt]
    if (!next) return
    if (pathFromLewisUrl(url) && pathFromLewisUrl(next) && canSyncBrowserPath()) {
      window.history.go(delta)
      return
    }
    setAt(nextAt)
    syncBrowserPath(next, 'replace')
  }

  // External "open this URL" requests (desktop shortcuts, Start ▸ Favorites, Run…).
  useEffect(() => {
    if (typeof win.props.url === 'string' && win.props.nonce) navigate(win.props.url)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.props.nonce])

  useEffect(() => {
    setAddress(displayUrl(url))
    setLoading(true)
    setStatus(`Opening page ${displayUrl(url)}...`)
    os.wm.setTitle(win.id, `${pageTitle(url, os)} - Internet Explorer`)
    contentRef.current?.scrollTo(0, 0)
    const id = window.setTimeout(() => {
      setLoading(false)
      setStatus('Done')
    }, url.startsWith('lewis://') ? 450 : 1200)
    return () => window.clearTimeout(id)
  }, [url, reload, os, win.id])

  // Align the first paint with the real URL without adding a history entry.
  useEffect(() => {
    syncBrowserPath(start, 'replace')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep IE history aligned with the real browser Back/Forward buttons.
  useEffect(() => {
    const onPop = () => {
      const next = lewisUrlFromPath(window.location.pathname)
      setHistory((entries) => {
        const index = entries.lastIndexOf(next)
        if (index >= 0) {
          setAt(index)
          return entries
        }
        setAt(entries.length)
        return [...entries, next]
      })
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // Intercept clicks on internal links inside page content (including the server-rendered home page).
  const onContentClick = (event: React.MouseEvent) => {
    const a = (event.target as Element).closest('a')
    if (!a || event.metaKey || event.ctrlKey || event.shiftKey) return
    const open = a.getAttribute('data-open')
    const path = a.getAttribute('data-path')
    const app = a.getAttribute('data-app')
    const href = a.getAttribute('href') ?? ''
    if (open) {
      event.preventDefault()
      navigate(open)
    } else if (path) {
      event.preventDefault()
      os.openPath(path)
    } else if (app) {
      event.preventDefault()
      os.launch(app)
    } else if (href.startsWith('#')) {
      event.preventDefault()
      contentRef.current?.querySelector(href)?.scrollIntoView({ block: 'start' })
    } else if (href === '/resume' || href.startsWith('/resume?')) {
      return
    } else if (href.startsWith('/projects/') || href === '/') {
      event.preventDefault()
      navigate(lewisUrlFromPath(href.split('?')[0] ?? href))
    } else if (/^https?:/.test(href) && parseGitHubUrl(href)) {
      event.preventDefault()
      navigate(href)
    }
  }

  const onContentOver = (event: React.MouseEvent) => {
    const a = (event.target as Element).closest('a')
    if (!a) return setStatus(loading ? status : 'Done')
    const open = a.getAttribute('data-open')
    setStatus(open ? displayUrl(open) : a.getAttribute('data-path') ?? a.href)
  }

  let page: ReactNode
  if (url === HOME) page = <div className="ie-home">{os.portfolio}</div>
  else if (url === 'lewis://google') page = <GoogleHome />
  else if (url.startsWith('lewis://projects/')) page = <ProjectPage slug={url.slice(17)} onNavigate={navigate} />
  else if (url.startsWith('lewis://search')) page = <SearchPage query={new URLSearchParams(url.split('?')[1] ?? '').get('q') ?? ''} />
  else if (parseGitHubUrl(url)) page = <GitHubPage url={url} />
  else if (isKnownFrameBlockedHost(url)) page = <CannotDisplay url={url} />
  else page = <iframe key={reload} className="ie-frame" src={url} title={url} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" />

  return (
    <div className="ie">
      <MenuBar
        menus={[
          { label: '&File', items: [{ label: '&New Window', disabled: true }, { label: '&Open...', onSelect: () => document.getElementById(`ie-addr-${win.id}`)?.focus() }, 'sep', { label: '&Print...', disabled: true }, 'sep', { label: '&Close', onSelect: () => os.wm.close(win.id) }] },
          { label: '&Edit', items: [{ label: 'Select &All', disabled: true }, { label: '&Find (on This Page)...', disabled: true }] },
          { label: '&View', items: [{ label: '&Stop', shortcut: 'Esc', onSelect: () => setLoading(false) }, { label: '&Refresh', shortcut: 'F5', onSelect: () => setReload((r) => r + 1) }, 'sep', { label: 'Full Scr&een', shortcut: 'F11', onSelect: () => os.wm.toggleMaximize(win.id) }] },
          {
            label: 'F&avorites',
            items: [
              { label: 'My Portfolio', icon: 'globe', onSelect: () => navigate(HOME) },
              { label: 'Résumé', icon: 'globe', onSelect: () => window.location.assign('/resume') },
              { label: 'GitHub', icon: 'globe', onSelect: () => navigate(`https://github.com/${profile.github}`) },
              'sep',
              ...os.data.projects.slice(0, 8).map((p) => ({ label: p.title, icon: 'globe', onSelect: () => navigate(`lewis://projects/${projectSlug(p.title)}`) })),
            ],
          },
          { label: '&Tools', items: [{ label: 'Internet &选项...', onSelect: () => os.launch('ieoptions') }, { label: 'Lewis Search 首页', onSelect: () => navigate('lewis://google') }] },
          { label: '&Help', items: [{ label: '&About Internet Explorer', onSelect: () => void os.msgBox({ title: 'About Internet Explorer', icon: 'info', text: 'Lewis 2000 Internet Explorer\nVersion 5.00.2614.3500\n\nCipher Strength: 128-bit\nProduct ID: LEWIS-1998-0815' }) }] },
        ]}
      />
      <div className="toolbar ie-toolbar">
        <div className="toolbar-grip" />
        <IeBtn icon="back" label="Back" disabled={at === 0} onClick={() => travel(-1)} />
        <IeBtn icon="forward" label="Forward" disabled={at >= history.length - 1} onClick={() => travel(1)} />
        <IeBtn icon="stop" label="Stop" disabled={!loading} onClick={() => setLoading(false)} />
        <IeBtn icon="refresh" label="Refresh" onClick={() => setReload((r) => r + 1)} />
        <IeBtn icon="home" label="Home" onClick={() => navigate(homePage)} />
        <div className="toolbar-sep" />
        <IeBtn icon="search" label="Search" onClick={() => navigate('lewis://search')} />
        <IeBtn icon="favorites" label="Favorites" onClick={() => navigate(HOME)} />
        <IeBtn icon="history" label="History" disabled={history.length < 2} onClick={() => setAt(0)} />
        <div className="toolbar-sep" />
        <IeBtn icon="mail" label="Mail" onClick={() => window.open(`mailto:${profile.email}`)} />
        <IeBtn icon="print" label="Print" disabled />
        <div className={`ie-throbber${loading ? ' is-loading' : ''}`} aria-hidden="true">
          <img src={iconSrc('logo', 32)} width={32} height={32} alt="" />
        </div>
      </div>
      <form
        className="toolbar ie-address"
        onSubmit={(event) => {
          event.preventDefault()
          navigate(normalizeInput(address))
        }}
      >
        <div className="toolbar-grip" />
        <label htmlFor={`ie-addr-${win.id}`}>A<u className="ak">d</u>dress</label>
        <div className="ie-address-field">
          <img src={iconSrc('globe', 16)} width={16} height={16} alt="" />
          <input id={`ie-addr-${win.id}`} type="text" value={address} onChange={(e) => setAddress(e.target.value)} onFocus={(e) => e.currentTarget.select()} />
        </div>
        <button type="submit" className="tool-btn ie-go">
          <img src={iconSrc('tb-forward', 16)} width={16} height={16} alt="" /> Go
        </button>
        <div className="toolbar-sep" />
        <span className="ie-links">Links</span>
      </form>
      <div className="ie-content sunken" ref={contentRef} onClick={onContentClick} onMouseOver={onContentOver} data-active={active || undefined}>
        {page}
      </div>
      <div className="status-bar">
        <span>
          <img src={iconSrc(loading ? 'tb-refresh' : 'document', 16)} width={16} height={16} alt="" style={{ verticalAlign: -4, marginRight: 4 }} />
          {status}
        </span>
        <span style={{ width: 110 }}>{loading && <span className="progress ie-progress"><i /><i /><i /><i /><i /><i /></span>}</span>
        <span style={{ width: 130 }}>
          <img src={iconSrc('globe', 16)} width={16} height={16} alt="" style={{ verticalAlign: -4, marginRight: 4 }} />
          Internet
        </span>
      </div>
    </div>
  )
}

function IeBtn({ icon, label, disabled, onClick }: { readonly icon: string; readonly label: string; readonly disabled?: boolean; readonly onClick?: () => void }) {
  return (
    <button type="button" className="tool-btn ie-btn" disabled={disabled} onClick={onClick}>
      <img src={iconSrc(`tb-${icon}`, 32)} width={20} height={20} alt="" />
      <span>{label}</span>
    </button>
  )
}

function ProjectPage({ slug, onNavigate }: { readonly slug: string; readonly onNavigate: (url: string) => void }) {
  const os = useOs()
  const project = os.data.projects.find((p) => projectSlug(p.title) === slug)
  if (!project) return <CannotDisplay url={`https://lewisliu.space/projects/${slug}`} />
  const index = os.data.projects.indexOf(project)
  const prev = os.data.projects[index - 1]
  const next = os.data.projects[index + 1]
  return (
    <article className="ie-doc">
      <p className="ie-crumbs">
        <a href="#" data-open={HOME}>Home</a> &gt; <a href="#" data-open={`${HOME}`}>Projects</a> &gt; {project.title}
      </p>
      <h1>{project.title}</h1>
      <p className="ie-lede">{project.description}</p>
      {project.image && <img className="ie-shot" src={project.image} alt={`${project.title} screenshot`} />}
      <table className="ie-facts">
        <tbody>
          <tr>
            <th>Tags</th>
            <td>{project.tags.join(' · ')}</td>
          </tr>
          {project.github && (
            <tr>
              <th>Source</th>
              <td>
                <a href={project.github} target="_blank" rel="noopener noreferrer" data-open={project.github}>
                  {project.github.replace('https://', '')}
                </a>
              </td>
            </tr>
          )}
          {project.demo && (
            <tr>
              <th>Website</th>
              <td>
                <a href={project.demo} target="_blank" rel="noopener noreferrer">
                  {project.demo.replace('https://', '')}
                </a>
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <div className="ie-md">
        <Markdown source={project.body} onLink={(href) => (href.startsWith('lewis://') || parseGitHubUrl(href) ? onNavigate(href) : window.open(href, '_blank', 'noopener'))} />
      </div>
      <hr />
      <p className="ie-pager">
        {prev ? <a href={`/projects/${projectSlug(prev.title)}`} data-open={`lewis://projects/${projectSlug(prev.title)}`}>&laquo; {prev.title}</a> : <span />}
        {next && <a href={`/projects/${projectSlug(next.title)}`} data-open={`lewis://projects/${projectSlug(next.title)}`}>{next.title} &raquo;</a>}
      </p>
    </article>
  )
}

function SearchPage({ query }: { readonly query: string }) {
  const os = useOs()
  const [q, setQ] = useState(query)
  const needle = q.trim().toLowerCase()
  const hits = os.data.projects.filter((p) => !needle || `${p.title} ${p.description} ${p.tags.join(' ')}`.toLowerCase().includes(needle))
  return (
    <div className="ie-doc ie-search">
      <h1 className="ie-search-logo">
        Lewis<span>Search</span>
      </h1>
      <form onSubmit={(e) => e.preventDefault()} className="ie-search-form">
        <input type="text" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <button type="submit" className="btn">Search</button>
      </form>
      <p>
        Found <b>{hits.length}</b> result(s){needle && <> for &ldquo;{q}&rdquo;</>}:
      </p>
      <ol>
        {hits.map((p) => (
          <li key={p.title}>
            <a href={`/projects/${projectSlug(p.title)}`} data-open={`lewis://projects/${projectSlug(p.title)}`}>{p.title}</a> &mdash; {p.description}
            <br />
            <small className="ie-search-url">lewisliu.space/projects/{projectSlug(p.title)}</small>
          </li>
        ))}
      </ol>
    </div>
  )
}

function CannotDisplay({ url }: { readonly url: string }) {
  return (
    <div className="ie-doc ie-error">
      <h1>
        <img src={iconSrc('info', 32)} width={32} height={32} alt="" /> The page cannot be displayed
      </h1>
      <p>The page you are looking for refuses to be shown inside a frame, or is currently unavailable.</p>
      <hr />
      <p>Please try the following:</p>
      <ul>
        <li>
          Open{' '}
          <a href={url} target="_blank" rel="noopener noreferrer">
            {url}
          </a>{' '}
          in a new window.
        </li>
        <li>Click the Back button to try another link.</li>
      </ul>
      <p className="ie-error-code">HTTP 403 &mdash; Framing forbidden<br />Internet Explorer</p>
    </div>
  )
}
