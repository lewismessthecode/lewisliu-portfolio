import { useState } from 'react'
import { iconSrc } from '../../os/icons/icons'
import { useOs, type AppProps } from '../../os/kernel'
import { resolveCommand } from './commands'

const HISTORY_KEY = 'l98.run'

export default function Run({ win }: AppProps) {
  const os = useOs()
  const [history] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]') as string[]
    } catch {
      return []
    }
  })
  const [value, setValue] = useState(history[0] ?? '')

  const submit = () => {
    const cmd = value.trim()
    if (!cmd) return
    if (resolveCommand(os, cmd)) {
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify([cmd, ...history.filter((h) => h !== cmd)].slice(0, 10)))
      } catch {
        /* ignore */
      }
      os.wm.close(win.id)
    } else {
      void os.msgBox({ title: cmd, icon: 'error', text: `Cannot find the file '${cmd}' (or one of its components). Make sure the path and filename are correct and that all required libraries are available.` })
    }
  }

  return (
    <form
      className="dlg"
      style={{ width: 347 }}
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <div className="dlg-row" style={{ alignItems: 'flex-start' }}>
        <img src={iconSrc('run', 32)} width={32} height={32} alt="" />
        <p>Type the name of a program, folder, document, or Internet resource, and Lewis 2000 will open it for you.</p>
      </div>
      <div className="dlg-row">
        <label htmlFor="run-input">
          <u className="ak">O</u>pen:
        </label>
        <input id="run-input" type="text" list="run-history" autoFocus value={value} onChange={(e) => setValue(e.target.value)} onFocus={(e) => e.currentTarget.select()} style={{ flex: 1 }} />
        <datalist id="run-history">
          {history.map((h) => (
            <option key={h} value={h} />
          ))}
        </datalist>
      </div>
      <div className="dlg-actions">
        <button type="submit" className="btn default">OK</button>
        <button type="button" className="btn" onClick={() => os.wm.close(win.id)}>Cancel</button>
        <button type="button" className="btn" onClick={() => os.launch('explorer', { props: { path: 'C:\\' } })}>
          <u className="ak">B</u>rowse...
        </button>
      </div>
    </form>
  )
}
