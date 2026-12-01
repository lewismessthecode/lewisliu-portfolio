import { useState } from 'react'
import { iconSrc } from '../../os/icons/icons'
import { useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import '../explorer/explorer.css'

const APPLETS = [
  { name: 'Display', icon: 'settings', app: 'display', about: 'Changes the appearance of your desktop: wallpaper, screen saver, colours.' },
  { name: 'System', icon: 'computer', app: 'sysprops', about: 'Provides system information about this computer and its owner.' },
  { name: 'Date/Time', icon: 'clock', app: 'datetime', about: 'Sets the date, time, and time zone for your computer.' },
  { name: 'Sounds', icon: 'speaker', app: 'display', about: 'Turns system sounds on or off.' },
  { name: 'Game Controllers', icon: 'joystick', app: 'pinball', about: 'Sets up game controllers. (Opens Pinball for testing.)' },
  { name: 'Internet', icon: 'globe', app: 'iexplore', about: 'Configures your Internet display and connection settings.' },
] as const

export default function ControlPanel({ win }: AppProps) {
  const os = useOs()
  const [sel, setSel] = useState<string | null>(null)
  const current = APPLETS.find((a) => a.name === sel)
  return (
    <div className="explorer">
      <MenuBar menus={[{ label: '&File', items: [{ label: '&Close', onSelect: () => os.wm.close(win.id) }] }, { label: '&View', items: [{ label: 'Lar&ge Icons', radio: true, checked: true }] }, { label: '&Help', items: [{ label: '&About Lewis 2000', onSelect: () => os.launch('sysprops') }] }]} />
      <div className="ex-main sunken">
        <aside className="ex-webview">
          <img src={iconSrc('controlPanel', 32)} width={32} height={32} alt="" />
          <h2>Control Panel</h2>
          <div className="ex-webview-rule" />
          <p>{current ? <><b>{current.name}</b><br />{current.about}</> : 'Use the settings in Control Panel to personalize your computer. Select an item to view its description.'}</p>
        </aside>
        <div className="ex-items view-large" role="listbox" onPointerDown={(e) => e.target === e.currentTarget && setSel(null)}>
          {APPLETS.map((a) => (
            <div key={a.name} role="option" aria-selected={sel === a.name} className={`ex-item${sel === a.name ? ' is-selected' : ''}`} onPointerDown={() => setSel(a.name)} onDoubleClick={() => os.launch(a.app)} onPointerUp={(e) => e.pointerType !== 'mouse' && os.launch(a.app)}>
              <span className="ex-icon" style={{ '--icon': `url("${iconSrc(a.icon, 32)}")` } as React.CSSProperties}>
                <img src={iconSrc(a.icon, 32)} alt="" />
              </span>
              <span className="ex-label">{a.name}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="status-bar"><span>{APPLETS.length} object(s)</span></div>
    </div>
  )
}
