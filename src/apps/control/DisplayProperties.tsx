import { useState, type CSSProperties, type ReactNode } from 'react'
import { gridToDataUri } from '../../os/icons/pixel'
import { useOs, useSettings, type AppProps } from '../../os/kernel'
import Screensaver from '../../os/shell/Screensaver'
import { PATTERNS, SCHEMES, type Settings } from '../../os/settings'
import { Tabs } from '../../os/ui/Tabs'
import './control.css'

const WALLPAPERS: Record<string, string> = { none: '(None)', setup: 'Setup', sunset: 'Sunset', carved: 'Carved Stone' }
const SAVERS: Record<Settings['screensaver'], string> = { none: '(None)', matrix: 'Matrix', starfield: 'Flying Through Space', mystify: 'Mystify Your Mind' }

function Monitor({ children, style }: { readonly children?: ReactNode; readonly style?: CSSProperties }) {
  return (
    <div className="monitor" aria-hidden="true">
      <div className="monitor-screen" style={style}>
        {children}
      </div>
      <div className="monitor-base" />
    </div>
  )
}

function patternStyle(pattern: string, scheme: string): CSSProperties {
  const grid = PATTERNS[pattern]
  return {
    ...(SCHEMES[scheme]?.vars as CSSProperties),
    backgroundColor: 'var(--desktop)',
    backgroundImage: grid ? `url("${gridToDataUri(grid.map((r) => r.replace(/1/g, 'k').replace(/0/g, '.')))}")` : undefined,
  }
}

export default function DisplayProperties({ win }: AppProps) {
  const os = useOs()
  const current = useSettings((s) => s)
  const [draft, setDraft] = useState<Settings>(current)
  const set = (patch: Partial<Settings>) => setDraft((d) => ({ ...d, ...patch }))
  const apply = () => os.settings.setState(draft)
  const dirty = JSON.stringify(draft) !== JSON.stringify(current)

  const background = (
    <div className="dp-pane">
      <Monitor style={patternStyle(draft.pattern, draft.scheme)}>
        {draft.wallpaper !== 'none' && <div className={`wallpaper wp-${draft.wallpaper}`} />}
      </Monitor>
      <div className="dp-row">
        <fieldset style={{ flex: 1 }}>
          <legend>Wallpaper</legend>
          <p>Select an HTML Document or a picture:</p>
          <div className="list dp-list" role="listbox" tabIndex={0}>
            {Object.entries(WALLPAPERS).map(([id, label]) => (
              <div key={id} role="option" aria-selected={draft.wallpaper === id} className={`list-row${draft.wallpaper === id ? ' is-selected' : ''}`} onClick={() => set({ wallpaper: id })}>
                {label}
              </div>
            ))}
          </div>
        </fieldset>
        <div className="dp-col">
          <label>
            <u className="ak">P</u>attern:
          </label>
          <select value={draft.pattern} onChange={(e) => set({ pattern: e.target.value })}>
            {Object.keys(PATTERNS).map((p) => (
              <option key={p} value={p}>
                {p === 'none' ? '(None)' : p.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}
              </option>
            ))}
          </select>
          <label>
            <u className="ak">D</u>isplay:
          </label>
          <select value={draft.wallpaperMode} onChange={(e) => set({ wallpaperMode: e.target.value as Settings['wallpaperMode'] })}>
            <option value="center">Center</option>
            <option value="tile">Tile</option>
            <option value="stretch">Stretch</option>
          </select>
        </div>
      </div>
    </div>
  )

  const saver = (
    <div className="dp-pane">
      <Monitor>{draft.screensaver !== 'none' && <Screensaver key={draft.screensaver} kind={draft.screensaver} preview />}</Monitor>
      <fieldset>
        <legend>Screen Saver</legend>
        <div className="dp-row">
          <select value={draft.screensaver} onChange={(e) => set({ screensaver: e.target.value as Settings['screensaver'] })} style={{ flex: 1 }}>
            {Object.entries(SAVERS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <button type="button" className="btn" disabled>
            Se<u className="ak">t</u>tings...
          </button>
        </div>
        <div className="dp-row" style={{ marginTop: 8 }}>
          <label htmlFor="dp-wait">
            <u className="ak">W</u>ait:
          </label>
          <input id="dp-wait" type="number" min={1} max={60} value={draft.screensaverMinutes} onChange={(e) => set({ screensaverMinutes: Math.max(1, Number(e.target.value) || 1) })} style={{ width: 52 }} />
          <span>minutes</span>
        </div>
      </fieldset>
    </div>
  )

  const appearance = (
    <div className="dp-pane">
      <div className="dp-preview" style={{ ...(SCHEMES[draft.scheme]?.vars as CSSProperties), background: 'var(--desktop)' }}>
        <div className="window" style={{ position: 'relative', left: 8, top: 8, width: 230 }}>
          <div className="title-bar" style={{ background: 'linear-gradient(90deg, var(--caption-i1), var(--caption-i2))' }}>
            <span className="title-bar-text">Inactive Window</span>
          </div>
        </div>
        <div className="window is-active" style={{ position: 'relative', left: 22, top: -2, width: 240 }}>
          <div className="title-bar">
            <span className="title-bar-text">Active Window</span>
            <div className="title-bar-controls">
              <span className="cap-btn cap-min" />
              <span className="cap-btn cap-max" />
              <span className="cap-btn cap-close" style={{ marginLeft: 2 }} />
            </div>
          </div>
          <div className="menu-bar">
            <span style={{ padding: '0 6px' }}>Normal</span>
            <span style={{ padding: '0 6px', color: 'var(--gray-text)' }}>Disabled</span>
            <span style={{ padding: '0 6px', background: 'var(--select)', color: 'var(--select-text)' }}>Selected</span>
          </div>
          <div className="sunken" style={{ height: 40, color: 'var(--window-text)', background: 'var(--window)' }}>
            Window Text
          </div>
        </div>
      </div>
      <div className="dp-row">
        <label htmlFor="dp-scheme">
          Sc<u className="ak">h</u>eme:
        </label>
        <select id="dp-scheme" value={draft.scheme} onChange={(e) => set({ scheme: e.target.value })} style={{ flex: 1 }}>
          {Object.entries(SCHEMES).map(([id, s]) => (
            <option key={id} value={id}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )

  const effects = (
    <div className="dp-pane">
      <fieldset>
        <legend>Visual effects</legend>
        <div className="dp-col" style={{ gap: 6 }}>
          <label className="check">
            <input type="checkbox" checked={draft.dragFullWindows} onChange={(e) => set({ dragFullWindows: e.target.checked })} />
            <span>Show window <u className="ak">c</u>ontents while dragging</span>
          </label>
          <label className="check">
            <input type="checkbox" checked={draft.animateWindows} onChange={(e) => set({ animateWindows: e.target.checked })} />
            <span><u className="ak">A</u>nimate windows, menus and lists</span>
          </label>
          <label className="check">
            <input type="checkbox" checked={draft.pet} onChange={(e) => set({ pet: e.target.checked })} />
            <span>Show the desktop <u className="ak">p</u>et (Q宠)</span>
          </label>
          <label className="check">
            <input type="checkbox" checked={draft.clock24} onChange={(e) => set({ clock24: e.target.checked })} />
            <span>Use <u className="ak">2</u>4-hour clock</span>
          </label>
          <label className="check">
            <input type="checkbox" checked={draft.prank} onChange={(e) => set({ prank: e.target.checked })} />
            <span>2000 年代 <u className="ak">v</u>irus 恶作剧（约每 3 次访问出现一次）</span>
          </label>
          <button type="button" className="btn small" style={{ alignSelf: 'flex-start' }} onClick={() => (window as unknown as { __l98prank?: () => void }).__l98prank?.()}>
            立即试一次
          </button>
        </div>
      </fieldset>
      <fieldset>
        <legend>Sounds</legend>
        <div className="dp-col" style={{ gap: 6 }}>
          <label className="check">
            <input type="checkbox" checked={draft.sound} onChange={(e) => set({ sound: e.target.checked })} />
            <span>Play system <u className="ak">s</u>ounds</span>
          </label>
          <div className="dp-row">
            <span>Volume:</span>
            <input type="range" min={0} max={100} value={Math.round(draft.volume * 100)} onChange={(e) => set({ volume: Number(e.target.value) / 100 })} style={{ flex: 1 }} />
          </div>
        </div>
      </fieldset>
    </div>
  )

  const settings = (
    <div className="dp-pane">
      <Monitor style={{ background: 'var(--desktop)' }} />
      <p>Display: Plug and Play Monitor on LL98 AGP Graphics</p>
      <div className="dp-row" style={{ alignItems: 'stretch' }}>
        <fieldset style={{ flex: 1 }}>
          <legend>Colors</legend>
          <select disabled defaultValue="hc" style={{ width: '100%' }}>
            <option value="hc">High Color (16 bit)</option>
          </select>
        </fieldset>
        <fieldset style={{ flex: 1 }}>
          <legend>Screen area</legend>
          <span>{typeof window === 'undefined' ? '' : `${window.innerWidth} by ${window.innerHeight} pixels`}</span>
        </fieldset>
      </div>
    </div>
  )

  return (
    <div className="dlg display-props">
      <Tabs
        tabs={[
          { label: 'Background', content: background },
          { label: 'Screen Saver', content: saver },
          { label: 'Appearance', content: appearance },
          { label: 'Effects', content: effects },
          { label: 'Settings', content: settings },
        ]}
      />
      <div className="dlg-actions">
        <button
          type="button"
          className="btn default"
          onClick={() => {
            apply()
            os.wm.close(win.id)
          }}
        >
          OK
        </button>
        <button type="button" className="btn" onClick={() => os.wm.close(win.id)}>
          Cancel
        </button>
        <button type="button" className="btn" disabled={!dirty} onClick={apply}>
          <u className="ak">A</u>pply
        </button>
      </div>
    </div>
  )
}
