import { useEffect, useRef, useState } from 'react'
import { iconSrc } from '../icons/icons'
import { useOs } from '../kernel'

export type PowerPhase = 'bios' | 'splash' | 'on' | 'confirm' | 'shutting' | 'off' | 'dos'

/** Power-on self test, Lewis BIOS edition. */
export function Bios({ onDone }: { readonly onDone: () => void }) {
  const os = useOs()
  const [mem, setMem] = useState(0)
  const [step, setStep] = useState(0)
  const drives = os.data.projects.slice(0, 4).map((p) => p.title.toUpperCase().replace(/[^A-Z0-9]+/g, ''))

  useEffect(() => {
    let kb = 0
    const id = window.setInterval(() => {
      kb = Math.min(65536, kb + 2048)
      setMem(kb)
      if (kb >= 65536) {
        window.clearInterval(id)
        let s = 0
        const id2 = window.setInterval(() => {
          s++
          setStep(s)
          if (s >= 7) {
            window.clearInterval(id2)
            window.setTimeout(onDone, 500)
          }
        }, 170)
      }
    }, 28)
    const skip = () => onDone()
    window.addEventListener('keydown', skip)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('keydown', skip)
    }
  }, [onDone])

  return (
    <div className="bios" onClick={onDone} role="status" aria-label="Booting">
      <div className="bios-head">
        <img src={iconSrc('logo', 32)} width={32} height={32} alt="" />
        <div>
          LewisBIOS v98.1, Energy Saving Edition
          <br />
          Copyright (C) 1984-98, Lewis Liu Technologies, Inc.
        </div>
      </div>
      <p>&nbsp;</p>
      <p>LL98 Mainboard Rev 1.2 &mdash; Shenzhen, PRC</p>
      <p>&nbsp;</p>
      <p>Main Processor : Pentium II 400MHz (100x4.0)</p>
      <p>Memory Testing : {mem}K {mem >= 65536 ? 'OK' : ''}</p>
      <p>&nbsp;</p>
      {step > 0 && <p>Lewis Plug and Play Extension v1.0A</p>}
      {step > 1 && <p>&nbsp;&nbsp;Detecting IDE Primary Master ... {drives[0] ?? 'LEWISDISK'} 4.3GB</p>}
      {step > 2 && <p>&nbsp;&nbsp;Detecting IDE Primary Slave&nbsp; ... {drives[1] ?? 'None'}</p>}
      {step > 3 && <p>&nbsp;&nbsp;Detecting IDE Secondary Master ... LEWIS 32X CD-ROM</p>}
      {step > 4 && <p>&nbsp;&nbsp;Detecting IDE Secondary Slave&nbsp; ... None</p>}
      {step > 5 && (
        <>
          <p>&nbsp;</p>
          <p>Starting Lewis98...</p>
        </>
      )}
      <div className="bios-foot">
        Press <b>DEL</b> to enter SETUP, any key to skip
        <br />
        11/30/98-i440BX-LL98-2A69KL4BC-00
      </div>
    </div>
  )
}

/** Original start-up splash: sky gradient, logotype, animated bar along the bottom. */
export function Splash({ onDone }: { readonly onDone: () => void }) {
  const os = useOs()
  useEffect(() => {
    os.sound('startup')
    const id = window.setTimeout(onDone, 2800)
    return () => window.clearTimeout(id)
  }, [onDone, os])
  return (
    <div className="splash" onClick={onDone} role="status" aria-label="Starting Lewis98">
      <div className="splash-sky" />
      <div className="splash-logo">
        <img src={iconSrc('logo', 32)} width={96} height={96} alt="" />
        <div className="splash-word">
          <small>Lewis Liu&reg;</small>
          <span>
            Lewis<b>98</b>
          </span>
          <em>Second Edition</em>
        </div>
      </div>
      <div className="splash-bar" />
    </div>
  )
}

export function ShutdownDialog({
  onCancel,
  onChoose,
}: {
  readonly onCancel: () => void
  readonly onChoose: (choice: 'shutdown' | 'restart' | 'dos' | 'logoff') => void
}) {
  const [choice, setChoice] = useState<'shutdown' | 'restart' | 'dos' | 'logoff'>('shutdown')
  const okRef = useRef<HTMLButtonElement>(null)
  useEffect(() => okRef.current?.focus(), [])
  return (
    <div className="shutdown-veil" role="presentation" onKeyDown={(event) => event.key === 'Escape' && onCancel()}>
      <div className="window is-active shutdown-dialog" role="dialog" aria-modal="true" aria-label="Shut Down Lewis98">
        <div className="title-bar">
          <span className="title-bar-text">Shut Down Lewis98</span>
          <div className="title-bar-controls">
            <button type="button" className="cap-btn cap-close" aria-label="Close" onClick={onCancel} />
          </div>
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span>What do you want the computer to do?</span>
              {(
                [
                  ['shutdown', '&Shut down'],
                  ['restart', '&Restart'],
                  ['dos', 'Restart in &MS-DOS mode'],
                  ['logoff', '&Log off Lewis'],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className="radio">
                  <input type="radio" name="shutdown" checked={choice === value} onChange={() => setChoice(value)} />
                  <span>
                    {label.split('&')[0]}
                    <u className="ak">{label.split('&')[1][0]}</u>
                    {label.split('&')[1].slice(1)}
                  </span>
                </label>
              ))}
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

export function ShuttingDown({ onDone }: { readonly onDone: () => void }) {
  const os = useOs()
  useEffect(() => {
    os.sound('shutdown')
    const id = window.setTimeout(onDone, 2600)
    return () => window.clearTimeout(id)
  }, [onDone, os])
  return (
    <div className="splash is-closing" role="status" aria-label="Lewis98 is shutting down">
      <div className="splash-sky" />
      <div className="splash-logo">
        <img src={iconSrc('logo', 32)} width={96} height={96} alt="" />
        <div className="splash-word">
          <span>
            Lewis<b>98</b>
          </span>
          <em>Please wait while your computer shuts down.</em>
        </div>
      </div>
    </div>
  )
}

export function SafeToTurnOff({ onPower }: { readonly onPower: () => void }) {
  return (
    <button type="button" className="safe-off" onClick={onPower} aria-label="Power on">
      <span>
        It&rsquo;s now safe to turn off
        <br />
        your computer.
      </span>
      <small>(click anywhere to power on)</small>
    </button>
  )
}
