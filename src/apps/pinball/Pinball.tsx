import { useEffect, useMemo, useRef, useState } from 'react'
import { useOs, useSettings, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import { loadBest, saveHigh } from '../games/scores'
import { CANVAS_H, CANVAS_W, renderFrame, renderStatic } from './render'
import { Sim, type SimEvent } from './sim'
import { RANKS } from './table'
import './pinball.css'

/** Small synth for table sounds (original blips, respects system volume). */
function useTableSound() {
  const ctxRef = useRef<AudioContext | null>(null)
  return (event: SimEvent, volume: number) => {
    const tones: Partial<Record<SimEvent, Array<[number, number, number, OscillatorType]>>> = {
      bumper: [[220, 0, 0.06, 'square'], [440, 0.02, 0.05, 'square']],
      sling: [[330, 0, 0.05, 'square']],
      flip: [[90, 0, 0.03, 'sawtooth']],
      lane: [[880, 0, 0.08, 'triangle'], [1320, 0.07, 0.1, 'triangle']],
      target: [[660, 0, 0.1, 'triangle']],
      saucer: [[196, 0, 0.25, 'sawtooth'], [147, 0.2, 0.3, 'sawtooth']],
      launch: [[120, 0, 0.18, 'sawtooth']],
      drain: [[392, 0, 0.2, 'square'], [294, 0.2, 0.2, 'square'], [196, 0.4, 0.45, 'square']],
      tilt: [[80, 0, 0.6, 'square']],
      save: [[523, 0, 0.1, 'square'], [784, 0.1, 0.2, 'square']],
      multiball: [523, 659, 784, 1047, 1319].map((f, i) => [f, i * 0.09, 0.14, 'square'] as [number, number, number, OscillatorType]),
      promote: [523, 659, 784, 1047].map((f, i) => [f, i * 0.12, 0.25, 'triangle'] as [number, number, number, OscillatorType]),
      fixed: [[988, 0, 0.08, 'square'], [1319, 0.08, 0.16, 'square']],
      newball: [[440, 0, 0.08, 'triangle'], [660, 0.08, 0.12, 'triangle']],
      gameover: [[262, 0, 0.3, 'triangle'], [196, 0.3, 0.6, 'triangle']],
    }
    const list = tones[event]
    if (!list || volume <= 0) return
    try {
      const ctx = (ctxRef.current ??= new AudioContext())
      if (ctx.state === 'suspended') void ctx.resume()
      const now = ctx.currentTime
      for (const [f, t, d, type] of list) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = type
        osc.frequency.value = f
        gain.gain.setValueAtTime(0.06 * volume, now + t)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + t + d)
        osc.connect(gain).connect(ctx.destination)
        osc.start(now + t)
        osc.stop(now + t + d + 0.02)
      }
    } catch {
      /* audio unavailable */
    }
  }
}

export default function Pinball({ win, active }: AppProps) {
  const os = useOs()
  const sound = useSettings((s) => s.sound)
  const volume = useSettings((s) => s.volume)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sim = useMemo(() => new Sim(Date.now() % 100000), [])
  const [hud, setHud] = useState({ score: 0, ball: 1, rank: 0, missions: 0, message: '', state: sim.state, charge: 0 })
  const [paused, setPaused] = useState(false)
  const [best, setBest] = useState(0)
  const play = useTableSound()
  const labels = useMemo(
    () =>
      os.data.projects
        .filter((p) => p.featuredOrder !== undefined)
        .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99))
        .slice(0, 4)
        .map((p) => p.title.toUpperCase().replace(/[^A-Z0-9 ]/g, '')),
    [os.data.projects],
  )
  const running = active && win.state !== 'minimized' && !paused

  useEffect(() => setBest(loadBest('pinball') ?? 0), [])

  // Main loop.
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const background = renderStatic(labels)
    let raf = 0
    let last = performance.now()
    let hudAt = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (running) sim.step(dt)
      for (const event of sim.drainEvents()) {
        if (sound) play(event, volume)
        if (event === 'gameover' && saveHigh('pinball', sim.score)) {
          setBest(sim.score)
          void os.msgBox({ title: 'Ship It! Pinball', icon: 'info', text: `New high score: ${sim.score.toLocaleString('en-US')}\nRank reached: ${sim.rankName}` })
        }
      }
      renderFrame(ctx, sim, background, Math.floor(now / 300) % 2 === 0)
      if (now - hudAt > 100) {
        hudAt = now
        setHud({ score: sim.score, ball: sim.ballNo, rank: sim.rank, missions: sim.missions, message: sim.message?.text ?? '', state: sim.state, charge: sim.plungerCharge })
      }
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [sim, labels, running, sound, volume, play, os])

  // Keyboard.
  useEffect(() => {
    if (!active) {
      sim.setFlipper(0, false)
      sim.setFlipper(1, false)
      return
    }
    const handle = (event: KeyboardEvent, down: boolean) => {
      if ((event.target as Element).closest('input, textarea')) return
      const k = event.key
      if (k === 'z' || k === 'Z' || (k === 'Shift' && event.location === 1) || k === 'ArrowLeft') sim.setFlipper(0, down)
      else if (k === '/' || k === '?' || (k === 'Shift' && event.location === 2) || k === 'ArrowRight') sim.setFlipper(1, down)
      else if (k === ' ' || k === 'Enter' || k === 'ArrowDown') sim.setPlunger(down)
      else if ((k === 'x' || k === 'X' || k === 'ArrowUp') && down) sim.nudge()
      else if (k === 'F2' && down) sim.newGame()
      else if (k === 'F3' && down) setPaused((p) => !p)
      else return
      event.preventDefault()
    }
    const onDown = (e: KeyboardEvent) => !e.repeat && handle(e, true)
    const onUp = (e: KeyboardEvent) => handle(e, false)
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [active, sim])

  // Touch / mouse: left half = left flipper, right half = right flipper, plunger lane = launch.
  const pointers = useRef(new Map<number, 'l' | 'r' | 'p'>())
  const zone = (event: React.PointerEvent<HTMLCanvasElement>): 'l' | 'r' | 'p' => {
    const r = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - r.left) / r.width
    const y = (event.clientY - r.top) / r.height
    if (x > 0.88 && y > 0.55) return 'p'
    return x < 0.46 ? 'l' : 'r'
  }
  const press = (z: 'l' | 'r' | 'p', down: boolean) => (z === 'p' ? sim.setPlunger(down) : sim.setFlipper(z === 'l' ? 0 : 1, down))

  const lcd = (n: number, width: number) => String(n).padStart(width, ' ')

  return (
    <div className="pinball">
      <MenuBar
        menus={[
          {
            label: '&Game',
            items: [
              { label: '&New Game', shortcut: 'F2', onSelect: () => sim.newGame() },
              { label: paused ? '&Resume Game' : '&Pause Game', shortcut: 'F3', onSelect: () => setPaused(!paused) },
              'sep',
              { label: '&High Scores...', onSelect: () => void os.msgBox({ title: 'High Scores', icon: 'info', text: `1.  Lewis      ${(Math.max(best, 1_998_000)).toLocaleString('en-US')}\n2.  You        ${best.toLocaleString('en-US')}` }) },
              'sep',
              { label: 'E&xit', onSelect: () => os.wm.close(win.id) },
            ],
          },
          { label: '&Options', items: [{ label: '&Sounds', checked: sound, onSelect: () => os.settings.setState({ sound: !sound }) }] },
          {
            label: '&Help',
            items: [
              {
                label: '&How to Play',
                onSelect: () =>
                  void os.msgBox({
                    title: 'Ship It! Pinball',
                    icon: 'info',
                    text: 'Z / Left Shift ......... left flipper\n/ / Right Shift ........ right flipper\nSpace (hold) ............ plunger\nX ............................ nudge (careful: TILT)\nF2 new game · F3 pause\n\nRoll over F-I-X to fix a bug. Light all four project\ntargets, then sink the DEPLOY saucer to SHIP IT\nand start multiball. Missions earn promotions,\nfrom Intern to Staff Engineer.\n\nTouch: tap left/right half for flippers,\nhold the bottom-right corner to launch.',
                  }),
              },
              { label: '&About Ship It! Pinball', onSelect: () => void os.msgBox({ title: 'About', icon: 'info', text: 'Ship It! Pinball for Lewis98\nAn original table. Physics by planck.js.' }) },
            ],
          },
        ]}
      />
      <div className="pb-body">
        <div className="pb-table sunken">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              const z = zone(e)
              pointers.current.set(e.pointerId, z)
              press(z, true)
            }}
            onPointerUp={(e) => {
              const z = pointers.current.get(e.pointerId)
              pointers.current.delete(e.pointerId)
              if (z) press(z, false)
            }}
            onPointerCancel={(e) => {
              const z = pointers.current.get(e.pointerId)
              pointers.current.delete(e.pointerId)
              if (z) press(z, false)
            }}
            onContextMenu={(e) => e.preventDefault()}
          />
          {paused && <div className="pb-paused">PAUSED — F3</div>}
        </div>
        <div className="pb-panel">
          <div className="pb-logo">
            <b>Ship It!</b>
            <span>PINBALL</span>
          </div>
          <div className="pb-display">
            <div className="pb-row">
              <span>BALL</span>
              <b>{hud.state === 'attract' ? '-' : Math.min(hud.ball, 3)}</b>
            </div>
            <div className="pb-score">{lcd(hud.score, 9)}</div>
            <div className="pb-msg">{hud.message || (hud.state === 'attract' ? 'PRESS SPACE' : RANKS[hud.rank])}</div>
          </div>
          <fieldset className="pb-box">
            <legend>Career</legend>
            <ol className="pb-ranks">
              {RANKS.map((r, i) => (
                <li key={r} className={i <= hud.rank ? 'is-on' : undefined}>
                  {r}
                </li>
              ))}
            </ol>
            <div>Missions: {hud.missions}</div>
          </fieldset>
          <div className="pb-meter" aria-label="Plunger power">
            <i style={{ height: `${Math.round(hud.charge * 100)}%` }} />
          </div>
          <div className="pb-best">High score: {Math.max(best, hud.score).toLocaleString('en-US')}</div>
          <div className="pb-touch">
            <button type="button" className="btn" onPointerDown={() => sim.setPlunger(true)} onPointerUp={() => sim.setPlunger(false)} onPointerLeave={() => sim.setPlunger(false)}>
              Launch
            </button>
            <button type="button" className="btn" onClick={() => sim.nudge()}>
              Nudge
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
