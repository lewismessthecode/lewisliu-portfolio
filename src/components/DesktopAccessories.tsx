import { useEffect, useRef } from 'react'
import { BACKGROUNDS } from '../lib/backgrounds'
import { useDesktop } from '../lib/desktop-context'

export function Readme() {
  const { executeCommand, openWindow } = useDesktop()
  return (
    <article className="readme-paper" aria-label="README.TXT">
      <h2>C:\Lewis\README.TXT</h2>
      <p>
        Welcome to my desktop. If you’re here for my work, open Portfolio or Resume. If you’re here to poke around,
        try a command, open QQ, or take a lap in Snake.
      </p>
      <dl>
        <div>
          <dt>Work</dt>
          <dd>
            <button className="readme-link" type="button" onClick={() => openWindow('portfolio')}>
              Open Portfolio
            </button>{' '}
            to see what I’m building.
          </dd>
        </div>
        <div>
          <dt>Now</dt>
          <dd>
            Run{' '}
            <button className="readme-link" type="button" onClick={() => executeCommand('now')}>
              now
            </button>{' '}
            in Terminal to see what I’m working on.
          </dd>
        </div>
        <div>
          <dt>Arcade</dt>
          <dd>The desktop has Minesweeper and Snake. Both work with the keyboard or on a touchscreen.</dd>
        </div>
      </dl>
      <p>Lewis</p>
    </article>
  )
}

export function ControlPanel({
  background,
  setBackground,
  powerEffects,
  setPowerEffects,
}: {
  readonly background: string
  readonly setBackground: (name: string) => void
  readonly powerEffects: boolean
  readonly setPowerEffects: (enabled: boolean) => void
}) {
  const { executeCommand, soundEnabled, toggleSound, player, petVisible, togglePet } = useDesktop()
  return (
    <div className="retro-app control-panel">
      <fieldset className="display-settings">
        <legend>Display</legend>
        <div className="settings-monitor" aria-hidden="true">
          <div className="desktop-background settings-preview" data-bg={background} />
        </div>
        <label>
          Wallpaper{' '}
          <select value={background} onChange={(event) => setBackground(event.target.value)}>
            {BACKGROUNDS.map(({ name, label }) => (
              <option key={name} value={name}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button className="retro-button" type="button" onClick={() => executeCommand('theme')}>
          Terminal themes…
        </button>
      </fieldset>
      <fieldset>
        <legend>Sounds, music &amp; desktop</legend>
        <label>
          <input type="checkbox" checked={soundEnabled} data-custom-sound onChange={toggleSound} /> Play system and
          arcade sounds
        </label>
        <label>
          <input
            type="checkbox"
            checked={player.playing || player.buffering}
            data-custom-sound
            onChange={player.togglePlay}
          />{' '}
          Play 2000s background music (千千静听)
        </label>
        <label>
          <input type="checkbox" checked={petVisible} data-custom-sound onChange={togglePet} /> Show desktop Q-Pet
          penguin
        </label>
        <label>
          <input
            type="checkbox"
            checked={powerEffects}
            onChange={(event) => setPowerEffects(event.target.checked)}
          />{' '}
          Show startup and shutdown animations
        </label>
      </fieldset>
    </div>
  )
}

export type PowerState = 'ready' | 'confirm' | 'closing' | 'off' | 'booting'

export function PowerScreen({
  power,
  cancel,
  shutDown,
  start,
}: {
  readonly power: Exclude<PowerState, 'ready'>
  readonly cancel: () => void
  readonly shutDown: () => void
  readonly start: () => void
}) {
  const primary = useRef<HTMLButtonElement>(null)
  useEffect(() => primary.current?.focus(), [power])

  if (power === 'confirm') {
    return (
      <div
        className="power-overlay power-overlay--confirm"
        onKeyDown={(event) => {
          if (event.key === 'Escape') cancel()
        }}
      >
        <section className="win98-window power-dialog" role="dialog" aria-modal="true" aria-labelledby="power-title">
          <div className="win98-titlebar">
            <span className="win98-titlebar-title" id="power-title">
              Shut Down
            </span>
          </div>
          <div className="power-dialog-content">
            <p>Close open programs and turn off this desktop?</p>
            <div className="retro-toolbar">
              <button className="retro-button" type="button" data-custom-sound onClick={shutDown}>
                Shut down
              </button>
              <button className="retro-button" type="button" ref={primary} onClick={cancel}>
                Cancel
              </button>
            </div>
          </div>
        </section>
      </div>
    )
  }

  if (power === 'booting') {
    return (
      <div className="power-overlay power-overlay--boot" role="status">
        <div className="boot-card">
          <span className="boot-dots" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <div>
            <div className="boot-name">
              Lewis Liu<span>98</span>
            </div>
            <p>Starting desktop…</p>
          </div>
        </div>
        <div className="boot-progress" aria-hidden="true">
          <span />
        </div>
      </div>
    )
  }

  return (
    <div className={`power-overlay power-overlay--black${power === 'closing' ? ' power-overlay--closing' : ''}`}>
      {power === 'closing' ? (
        <p role="status">Shutting down…</p>
      ) : (
        <>
          <p>It’s now safe to turn off your computer.</p>
          <button className="retro-button power-on" type="button" data-custom-sound ref={primary} onClick={start}>
            Power on
          </button>
        </>
      )}
    </div>
  )
}
