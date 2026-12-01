import { useEffect, useState } from 'react'
import { useOs, type AppProps } from '../../os/kernel'
import { Tabs } from '../../os/ui/Tabs'
import './control.css'

function Clock({ now }: { readonly now: Date }) {
  const hand = (turns: number, length: number, width: number) => {
    const a = turns * Math.PI * 2 - Math.PI / 2
    return <line x1={75} y1={75} x2={75 + Math.cos(a) * length} y2={75 + Math.sin(a) * length} stroke="#000" strokeWidth={width} />
  }
  return (
    <svg className="dt-clock" viewBox="0 0 150 150" shapeRendering="crispEdges" aria-label={now.toLocaleTimeString()}>
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i / 60) * Math.PI * 2
        const big = i % 5 === 0
        return <rect key={i} x={75 + Math.cos(a) * 64 - (big ? 3 : 1)} y={75 + Math.sin(a) * 64 - (big ? 3 : 1)} width={big ? 6 : 2} height={big ? 6 : 2} fill={big ? '#008080' : '#000'} />
      })}
      {hand((now.getHours() % 12) / 12 + now.getMinutes() / 720, 36, 4)}
      {hand(now.getMinutes() / 60, 54, 3)}
      <line x1={75} y1={75} x2={75 + Math.cos((now.getSeconds() / 60) * Math.PI * 2 - Math.PI / 2) * 58} y2={75 + Math.sin((now.getSeconds() / 60) * Math.PI * 2 - Math.PI / 2) * 58} stroke="#800000" strokeWidth={1} />
    </svg>
  )
}

export default function DateTime({ win }: AppProps) {
  const os = useOs()
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay()
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const pane = (
    <div className="dt-pane">
      <fieldset>
        <legend>Date</legend>
        <div className="dp-row" style={{ marginBottom: 6 }}>
          <select disabled value={now.getMonth()} style={{ width: 100 }}>
            <option value={now.getMonth()}>{now.toLocaleString('en-US', { month: 'long' })}</option>
          </select>
          <input type="number" disabled value={now.getFullYear()} style={{ width: 60 }} />
        </div>
        <div className="dt-cal">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <span key={i} className="head">{d}</span>
          ))}
          {Array.from({ length: first }, (_, i) => <span key={`e${i}`} />)}
          {Array.from({ length: days }, (_, i) => (
            <span key={i} className={i + 1 === now.getDate() ? 'today' : undefined}>{i + 1}</span>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Time</legend>
        <Clock now={now} />
        <input type="text" disabled value={now.toLocaleTimeString('en-US')} style={{ width: '100%', textAlign: 'center' }} />
      </fieldset>
    </div>
  )
  const zone = (
    <div style={{ minHeight: 230 }}>
      <select disabled style={{ width: '100%' }}>
        <option>{Intl.DateTimeFormat().resolvedOptions().timeZone}</option>
      </select>
    </div>
  )
  return (
    <div className="dlg datetime">
      <Tabs tabs={[{ label: 'Date & Time', content: pane }, { label: 'Time Zone', content: zone }]} />
      <div className="dlg-actions">
        <button type="button" className="btn default" onClick={() => os.wm.close(win.id)}>OK</button>
        <button type="button" className="btn" onClick={() => os.wm.close(win.id)}>Cancel</button>
      </div>
    </div>
  )
}
