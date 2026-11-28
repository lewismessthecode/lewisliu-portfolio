import { useState } from 'react'
import type { SiteData } from '../lib/commands'
import { useDesktop } from '../lib/desktop-context'

const folders = ['Projects', 'Notes', 'Resume'] as const
type Folder = 'C:' | (typeof folders)[number]
type Entry = { name: string } & (
  | { kind: 'folder'; folder: Folder }
  | { kind: 'app'; app: 'readme' | 'resume' | 'qq' }
  | { kind: 'jotion' }
  | { kind: 'note'; slug: string }
  | { kind: 'link'; href: string }
)

export default function Explorer({ data }: { readonly data: SiteData }) {
  const { openWindow, openJotion, executeCommand, browse } = useDesktop()
  const [folder, setFolder] = useState<Folder>('C:')
  const entries: Record<Folder, readonly Entry[]> = {
    'C:': [
      ...folders.map((name) => ({ name, kind: 'folder' as const, folder: name })),
      { name: 'Jotion.exe', kind: 'jotion' },
      { name: 'QQ.exe', kind: 'app', app: 'qq' },
      { name: 'README.TXT', kind: 'app', app: 'readme' },
    ],
    Projects: data.projects.flatMap(({ title, demo, github }) => {
      const href = github ?? demo
      return href ? [{ name: title, kind: 'link' as const, href }] : []
    }),
    Notes: data.garden.map(({ title, slug }) => ({ name: title, kind: 'note', slug })),
    Resume: [{ name: 'Resume', kind: 'app', app: 'resume' }],
  }
  const visible = entries[folder]
  const path = folder === 'C:' ? 'C:\\' : `C:\\${folder}`

  return (
    <div className="inside-explorer">
      <div className="explorer-toolbar">
        <button className="retro-button" type="button" disabled={folder === 'C:'} onClick={() => setFolder('C:')}>
          ↑ Up
        </button>
        <label htmlFor="explorer-address">Address</label>
        <input id="explorer-address" value={path} readOnly />
      </div>
      <div className="explorer-panes">
        <nav className="win98-inset explorer-tree" aria-label="Folders">
          {(['C:', ...folders] satisfies Folder[]).map((name) => (
            <button
              key={name}
              type="button"
              aria-current={folder === name ? 'location' : undefined}
              onClick={() => setFolder(name)}
            >
              <span className="window-folder-icon" aria-hidden="true" />
              {name}
            </button>
          ))}
        </nav>
        <section className="win98-inset explorer-files" aria-label={`Contents of ${path}`}>
          <div className="explorer-list-heading">Name</div>
          {visible.length === 0 ? (
            <p>This folder is empty.</p>
          ) : (
            <ul>
              {visible.map((entry) => {
                const label = (
                  <>
                    <span
                      className={entry.kind === 'folder' ? 'window-folder-icon' : 'window-document-icon'}
                      aria-hidden="true"
                    />
                    {entry.name}
                  </>
                )
                if (entry.kind === 'link') {
                  return (
                    <li key={entry.name}>
                      <button type="button" onClick={() => browse(entry.href)}>
                        {label}
                      </button>
                    </li>
                  )
                }
                return (
                  <li key={entry.name}>
                    <button
                      type="button"
                      onClick={() => {
                        if (entry.kind === 'folder') setFolder(entry.folder)
                        if (entry.kind === 'app') openWindow(entry.app)
                        if (entry.kind === 'jotion') openJotion()
                        if (entry.kind === 'note') executeCommand(`read ${entry.slug}`)
                      }}
                    >
                      {label}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
      <div className="explorer-status">
        {visible.length} {visible.length === 1 ? 'object' : 'objects'}
      </div>
    </div>
  )
}
