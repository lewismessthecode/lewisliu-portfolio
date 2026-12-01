import { useEffect, useRef, useState } from 'react'
import { iconSrc } from '../icons/icons'
import { useOs } from '../kernel'
import { playStartup } from '../sounds'

export type PowerPhase = 'splash' | 'on' | 'confirm' | 'saving' | 'off'
export type ShutdownChoice = 'logoff' | 'shutdown' | 'restart' | 'dos'

const BOOT_MS = 2600

/**
 * Classic Win2000-style boot screen: logo panel, colour band, "Starting up…" progress bar and the
 * startup sound, then straight to the desktop. If the browser blocks audio (no gesture yet), a click
 * or key press during the boot plays it and holds the screen until the music has finished.
 * Drop public/boot/logo.png or public/boot/startup.mp3 in to use your own logo or sound.
 */
export function Splash({ onDone }: { readonly onDone: () => void }) {
  const os = useOs()
  const [progress, setProgress] = useState(0)
  const [logoOk, setLogoOk] = useState(true)
  const blocked = useRef(false)
  const timer = useRef(0)

  useEffect(() => {
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      setProgress(Math.min(100, ((now - start) / BOOT_MS) * 100))
      if (now - start < BOOT_MS) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    timer.current = window.setTimeout(onDone, BOOT_MS)
    const s = os.settings.getState()
    if (s.sound) void playStartup(s.volume).then((r) => (blocked.current = r === 'blocked'))
    const unlock = () => {
      if (!blocked.current) return
      blocked.current = false
      const st = os.settings.getState()
      void playStartup(st.volume)
      // Let the music finish before the desktop appears.
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(onDone, BOOT_MS)
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(timer.current)
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [onDone, os])

  return (
    <div className="splash2k" role="status" aria-label="Lewis 2000 is starting up">
      <div className="splash2k-panel">
        <div className="splash2k-top">
          {logoOk ? (
            <img className="splash2k-logo" src="/boot/logo.png" alt="" onError={() => setLogoOk(false)} />
          ) : (
            <img src={iconSrc('logo', 32)} width={72} height={72} alt="" />
          )}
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
