import { useEffect, useRef, useState } from 'react'
import { iconSrc } from '../icons/icons'
import { useOs } from '../kernel'

export type PowerPhase = 'standby' | 'bios' | 'loader' | 'splash' | 'on' | 'confirm' | 'saving' | 'off'
export type ShutdownChoice = 'logoff' | 'shutdown' | 'restart' | 'dos'

/** First visit: a dark screen with a power button (the click also unlocks browser audio). */
export function PowerButton({ onPower }: { readonly onPower: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return (
    <div className="standby" role="dialog" aria-label="Power on">
      <button ref={ref} type="button" className="power-button" onClick={onPower} aria-label="Power on">
        <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
          <path d="M24 6v18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <path d="M14 13a14 14 0 1 0 20 0" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </button>
      <span className="standby-led" />
      <p>Press the power button to start Lewis 2000</p>
      <small>LL-1997 · Shenzhen</small>
    </div>
  )
}

/** Power-on self test, Lewis BIOS edition (dated 1997). */
export function Bios({ onDone }: { readonly onDone: () => void }) {
  const os = useOs()
  const [mem, setMem] = useState(0)
  const [step, setStep] = useState(0)
  const drives = os.data.projects.slice(0, 2).map((p) => p.title.toUpperCase().replace(/[^A-Z0-9]+/g, ''))

  useEffect(() => {
    let kb = 0
    let id2 = 0
    const id = window.setInterval(() => {
      kb = Math.min(131072, kb + 4096)
      setMem(kb)
      if (kb >= 131072) {
        window.clearInterval(id)
        let s = 0
        id2 = window.setInterval(() => {
          s++
          setStep(s)
          if (s >= 6) {
            window.clearInterval(id2)
            window.setTimeout(onDone, 450)
          }
        }, 150)
      }
    }, 25)
    const skip = () => onDone()
    window.addEventListener('keydown', skip)
    return () => {
      window.clearInterval(id)
      window.clearInterval(id2)
      window.removeEventListener('keydown', skip)
    }
  }, [onDone])

  return (
    <div className="bios" onClick={onDone} role="status" aria-label="Power-on self test">
      <div className="bios-head">
        <img src={iconSrc('logo', 32)} width={32} height={32} alt="" />
        <div>
          LewisBIOS v6.00LL, Energy Saving Edition
          <br />
          Copyright (C) 1984-97, Lewis Liu Technologies, Inc.
        </div>
      </div>
      <p>&nbsp;</p>
      <p>LL-1997 Mainboard Rev 2.0 &mdash; Shenzhen, PRC</p>
      <p>&nbsp;</p>
      <p>Main Processor : Pentium III 800MHz (133x6.0)</p>
      <p>Memory Testing : {mem}K {mem >= 131072 ? 'OK' : ''}</p>
      <p>&nbsp;</p>
      {step > 0 && <p>Lewis Plug and Play Extension v1.0A</p>}
      {step > 1 && <p>&nbsp;&nbsp;Detecting IDE Primary Master ... {drives[0] ?? 'LEWISDISK'} 20.4GB</p>}
      {step > 2 && <p>&nbsp;&nbsp;Detecting IDE Primary Slave&nbsp; ... {drives[1] ?? 'None'}</p>}
      {step > 3 && <p>&nbsp;&nbsp;Detecting IDE Secondary Master ... LEWIS 52X CD-ROM</p>}
      {step > 4 && <p>&nbsp;&nbsp;Detecting IDE Secondary Slave&nbsp; ... None</p>}
      <div className="bios-foot">
        Press <b>DEL</b> to enter SETUP, any key to skip
        <br />
        08/15/97-i815E-LL2000-1997LEWIS-00
      </div>
    </div>
  )
}

/** NT-loader style text screen with a white progress bar. */
export function Loader({ onDone }: { readonly onDone: () => void }) {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setProgress((p) => Math.min(100, p + 4)), 45)
    const done = window.setTimeout(onDone, 1400)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(done)
    }
  }, [onDone])
  return (
    <div className="loader" onClick={onDone} role="status" aria-label="Starting Lewis 2000">
      <div className="loader-bar">
        <span>Starting Lewis 2000...</span>
        <div className="loader-track">
          <i style={{ width: `${progress}%` }} />
        </div>
      </div>
      <p className="loader-hint">For troubleshooting and advanced startup options for Lewis 2000, press F8.</p>
    </div>
  )
}

/** Win2000-style splash: light panel with logotype, colour band, progress bar. */
export function Splash({ onDone }: { readonly onDone: () => void }) {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setProgress((p) => Math.min(100, p + 2.5)), 50)
    const done = window.setTimeout(onDone, 2400)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(done)
    }
  }, [onDone])
  return (
    <div className="splash2k" onClick={onDone} role="status" aria-label="Lewis 2000 is starting up">
      <div className="splash2k-panel">
        <div className="splash2k-top">
          <img src={iconSrc('logo', 32)} width={72} height={72} alt="" />
          <div className="splash2k-word">
            <span className="splash2k-brand">
              Lewis<b>2000</b>
            </span>
            <span className="splash2k-edition">Professional</span>
            <span className="splash2k-built">Built on 1997 Technology</span>
          </div>
        </div>
        <div className="splash2k-band" />
        <div className="splash2k-bottom">
          <div className="splash2k-progress">
            <i style={{ width: `${progress}%` }} />
          </div>
          <span>Starting up...</span>
          <small>Copyright &copy; 1997-2000 Lewis Liu. All rights reserved.</small>
        </div>
      </div>
    </div>
  )
}

const CHOICES: ReadonlyArray<{ value: ShutdownChoice; label: string; help: string }> = [
  { value: 'logoff', label: 'Log off Lewis', help: 'Ends your session, leaving the computer running on full power.' },
  { value: 'shutdown', label: 'Shut down', help: 'Ends your session and shuts down Lewis 2000 so that you can safely turn off power.' },
  { value: 'restart', label: 'Restart', help: 'Ends your session, shuts down Lewis 2000, and starts Lewis 2000 again.' },
  { value: 'dos', label: 'Restart in Command Prompt mode', help: 'Ends your session and opens a full-screen Command Prompt.' },
]

export function ShutdownDialog({ onCancel, onChoose }: { readonly onCancel: () => void; readonly onChoose: (choice: ShutdownChoice) => void }) {
  const [choice, setChoice] = useState<ShutdownChoice>('shutdown')
  const okRef = useRef<HTMLButtonElement>(null)
  useEffect(() => okRef.current?.focus(), [])
  const current = CHOICES.find((c) => c.value === choice)!
  return (
    <div className="shutdown-veil" role="presentation" onKeyDown={(event) => event.key === 'Escape' && onCancel()}>
      <div className="window is-active shutdown-dialog" role="dialog" aria-modal="true" aria-label="Shut Down Lewis 2000">
        <div className="title-bar">
          <span className="title-bar-text">Shut Down Lewis 2000</span>
          <div className="title-bar-controls">
            <button type="button" className="cap-btn cap-close" aria-label="Close" onClick={onCancel} />
          </div>
        </div>
        <div className="shutdown-banner">
          <span>
            Lewis<b>2000</b>
          </span>
          <em>Professional</em>
          <small>Built on 1997 Technology</small>
        </div>
        <form
          className="dlg"
          onSubmit={(event) => {
            event.preventDefault()
            onChoose(choice)
          }}
        >
          <div className="dlg-row" style={{ alignItems: 'flex-start' }}>
            <img src={iconSrc('shutdown', 32)} width={32} height={32} alt="" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
              <label htmlFor="shutdown-choice">What do you want the computer to do?</label>
              <select id="shutdown-choice" value={choice} onChange={(event) => setChoice(event.target.value as ShutdownChoice)}>
                {CHOICES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <p className="shutdown-help">{current.help}</p>
            </div>
          </div>
          <div className="dlg-actions">
            <button ref={okRef} type="submit" className="btn default">
              OK
            </button>
            <button type="button" className="btn" onClick={onCancel}>
              Cancel
            </button>
            <button type="button" className="btn" disabled>
              <u className="ak">H</u>elp
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/** "Saving your settings…" box shown while the session ends. */
export function SavingSettings({ onDone, text = 'Saving your settings...' }: { readonly onDone: () => void; readonly text?: string }) {
  const os = useOs()
  useEffect(() => {
    os.sound('shutdown')
    const id = window.setTimeout(onDone, 2600)
    return () => window.clearTimeout(id)
  }, [onDone, os])
  return (
    <div className="saving-veil" role="status" aria-label={text}>
      <div className="window is-active saving-box">
        <div className="shutdown-banner small">
          <span>
            Lewis<b>2000</b>
          </span>
          <em>Professional</em>
        </div>
        <div className="saving-body">
          <img src={iconSrc('computer', 32)} width={32} height={32} alt="" />
          <span>{text}</span>
        </div>
      </div>
    </div>
  )
}

export function SafeToTurnOff({ onPower }: { readonly onPower: () => void }) {
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return (
    <div className="safe-off2k" role="dialog" aria-label="Shutdown Computer">
      <div className="window is-active safe-box">
        <div className="title-bar">
          <span className="title-bar-text">Shutdown Computer</span>
        </div>
        <div className="dlg">
          <div className="dlg-row">
            <img src={iconSrc('shutdown', 32)} width={32} height={32} alt="" />
            <span>It is now safe to turn off your computer.</span>
          </div>
          <div className="dlg-actions center">
            <button ref={ref} type="button" className="btn default" onClick={onPower}>
              <u className="ak">R</u>estart
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
