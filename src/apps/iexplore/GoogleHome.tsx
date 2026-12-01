import { useState } from 'react'
import { useOs } from '../../os/kernel'
import { projectSlug } from '../../os/fs/tree'

/** A Google-circa-2000-style start page for Internet Explorer. */
export default function GoogleHome() {
  const os = useOs()
  const [q, setQ] = useState('')
  const term = q.trim()
  const local = term ? os.data.projects.filter((p) => `${p.title} ${p.description} ${p.tags.join(' ')}`.toLowerCase().includes(term.toLowerCase())) : []
  return (
    <div className="gg">
      <div className="gg-top">
        <span>Lewis Search</span>
        <a href="https://www.google.com" target="_blank" rel="noopener noreferrer">
          google.com ↗
        </a>
      </div>
      <form
        className="gg-form"
        onSubmit={(e) => {
          e.preventDefault()
          window.open(`https://www.google.com/search?q=${encodeURIComponent(term)}`, '_blank', 'noopener')
        }}
      >
        <div className="gg-logo" aria-label="Lewis Search">
          <b>L</b>
          <b>e</b>
          <b>w</b>
          <b>i</b>
          <b>s</b>
          <i>Search</i>
        </div>
        <div className="gg-box">
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="搜索" />
          <button type="submit" aria-label="搜索">🔍</button>
        </div>
        <div className="gg-buttons">
          <button type="submit">Google 搜索</button>
          <button type="button" onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(term)}&btnI=1`, '_blank', 'noopener')}>
            手气不错
          </button>
        </div>
      </form>
      {local.length > 0 && (
        <div className="gg-local">
          <p>本站找到 {local.length} 个结果：</p>
          <ul>
            {local.map((p) => (
              <li key={p.title}>
                <a href={`#/projects/${projectSlug(p.title)}`} data-open={`lewis://projects/${projectSlug(p.title)}`}>
                  {p.title}
                </a>{' '}
                — {p.description}
              </li>
            ))}
          </ul>
        </div>
      )}
      <footer className="gg-foot">
        <span>©2000 Lewis Search</span>
        <span>最好用 800×600 分辨率浏览</span>
      </footer>
    </div>
  )
}
