import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { iconSrc } from '../../os/icons/icons'
import { useOs, type AppProps } from '../../os/kernel'
import { promptFor, runDos, type DosSession } from './commands'
import './dos.css'

interface Line {
  readonly text: string
  readonly tone?: 'err' | 'hi'
}

const BANNER = 'Lewis 2000 [Version 5.00.1997]\n(C) Copyright 1985-2000 Lewis Liu Corp.\n\nType HELP for a list of commands.\n'

export default function Dos({ win, active }: AppProps) {
  const os = useOs()
  const [lines, setLines] = useState<Line[]>([{ text: BANNER }])
  const [cwd, setCwd] = useState('C:\\Documents and Settings\\Lewis')
  const [input, setInput] = useState('')
  const history = useRef<string[]>([])
  const histAt = useRef(-1)
  const screen = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const ran = useRef(false)

  const exec = (raw: string) => {
    const out: Line[] = [{ text: `${promptFor(cwd)}${raw}` }]
    let cleared = false
    const session: DosSession = {
      cwd,
      os,
      print: (text, tone) => out.push({ text, tone }),
      clear: () => {
        cleared = true
        out.length = 0
      },
      exit: () => os.wm.close(win.id),
    }
    runDos(session, raw)
    setLines((prev) => (cleared ? out : [...prev, ...out, { text: '' }]))
    setCwd(session.cwd)
    if (raw.trim()) history.current = [raw, ...history.current.filter((h) => h !== raw)].slice(0, 50)
    histAt.current = -1
  }

  useEffect(() => {
    const cmd = typeof win.props.cmd === 'string' ? win.props.cmd : null
    if (cmd && !ran.current) {
      ran.current = true
      exec(cmd)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useLayoutEffect(() => {
    if (screen.current) screen.current.scrollTop = screen.current.scrollHeight
  }, [lines])

  useEffect(() => {
    if (active) inputRef.current?.focus({ preventScroll: true })
  }, [active])

  return (
    <div className="dos">
      <div className="toolbar dos-toolbar">
        <select aria-label="Font size" defaultValue="auto">
          <option value="auto">Auto</option>
          <option>8 x 12</option>
        </select>
        <div className="toolbar-sep" />
        <button type="button" className="tool-btn" title="Full screen" onClick={() => os.wm.toggleMaximize(win.id)}>
          <img src={iconSrc('tb-fullscreen', 16)} width={16} height={16} alt="" />
        </button>
      </div>
      <div className="dos-screen" ref={screen} onClick={() => inputRef.current?.focus()}>
        {lines.map((line, index) => (
          <pre key={index} className={line.tone ? `dos-${line.tone}` : undefined}>
            {line.text}
          </pre>
        ))}
        <form
          className="dos-input"
          onSubmit={(event) => {
            event.preventDefault()
            exec(input)
            setInput('')
          }}
        >
          <span>{promptFor(cwd)}</span>
          <span className="dos-typed">
            {input}
            <i className="dos-cursor" />
          </span>
          <input
            ref={inputRef}
            value={input}
            aria-label="Command"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                event.preventDefault()
                const next = Math.max(-1, Math.min(history.current.length - 1, histAt.current + (event.key === 'ArrowUp' ? 1 : -1)))
                histAt.current = next
                setInput(next < 0 ? '' : history.current[next])
              } else if (event.key === 'Escape') setInput('')
            }}
          />
        </form>
      </div>
    </div>
  )
}
