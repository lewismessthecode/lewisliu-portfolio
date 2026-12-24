import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointer } from 'react'
import { playPhysicalClick, scheduleEntryChime } from '../sounds'
import { DEFAULT_SWITCH, KEY_SWITCHES, preloadKeySample, restoreSwitch, type KeySwitch } from './key-samples'
import BootCard from './BootCard'
import geometry from './hotspots.json'
import type { mountRoom } from './room'
import './retro-pc.css'

const RUN_MS = 1320
const screen = { x: 42.52, y: 48.22, w: 26.2, h: 29.3 }
const polygon = (points: number[][]) => points.map((p) => p.join(',')).join(' ')
const SOUND_KEY = 'lewis2000.keyboard-switch'
const pin = ([x, y]: number[]): CSSProperties => ({ left: `${x}%`, top: `${y}%` })

export default function RetroPc({ onEnter, getAudio, startupFile }: {
  readonly onEnter: () => void
  readonly getAudio: () => { sound: boolean; volume: number }
  readonly startupFile?: string
}) {
  const [entering, setEntering] = useState(false)
  const started = useRef(false)
  const done = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const [mode, setMode] = useState<'loading' | 'live' | 'static'>('loading')
  const live = mode === 'live'
  const [keySwitch, setKeySwitch] = useState<KeySwitch>(DEFAULT_SWITCH)
  const soundProfile = useRef<KeySwitch>(DEFAULT_SWITCH)
  const cancelLoad = useRef<() => void>(() => {})
  const room = useRef<Awaited<ReturnType<typeof mountRoom>>>(undefined)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLElement>(null)
  const switchFeedback = useRef<Animation | null>(null)

  const click = useCallback((kind: 'key' | 'mouse' | 'power', label?: string) => {
    const { sound, volume } = getAudio()
    if (sound) playPhysicalClick(kind, volume, soundProfile.current, label)
  }, [getAudio])

  const finish = useCallback(() => {
    if (done.current) return
    done.current = true
    window.clearTimeout(timer.current)
    onEnter()
  }, [onEnter])

  const enter = useCallback((kind?: 'key' | 'mouse' | 'power') => {
    if (started.current) return
    started.current = true
    if (!room.current && mode === 'loading') {
      cancelLoad.current()
      if (kind) click(kind, kind === 'key' ? 'Enter' : undefined)
      const { sound, volume } = getAudio()
      if (sound) scheduleEntryChime(volume, 0, startupFile)
      finish()
      return
    }
    if (kind) click(kind, kind === 'key' ? 'Enter' : undefined)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const { sound, volume } = getAudio()
    if (sound) scheduleEntryChime(volume, reduced ? 0 : .79, startupFile)
    const box = scene.current?.getBoundingClientRect()
    const viewport = surface.current?.getBoundingClientRect()
    if (!box || !viewport || reduced) {
      finish()
      return
    }
    if (room.current) {
      room.current.boot()
      setEntering(true)
      timer.current = window.setTimeout(finish, RUN_MS + 100)
      return
    }
    const x = viewport.left + viewport.width / 2 - (box.left + box.width * screen.x / 100)
    const y = viewport.top + viewport.height / 2 - (box.top + box.height * screen.y / 100)
    const scale = Math.max(viewport.width / (box.width * screen.w / 100), viewport.height / (box.height * screen.h / 100)) * 1.2
    scene.current?.style.setProperty('--zoom-x', `${x}px`)
    scene.current?.style.setProperty('--zoom-y', `${y}px`)
    scene.current?.style.setProperty('--zoom-scale', String(scale))
    setEntering(true)
    timer.current = window.setTimeout(finish, RUN_MS + 100)
  }, [click, finish, getAudio, startupFile, mode])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      const target = event.target instanceof HTMLElement ? event.target : null
      if (target?.closest('input, select, textarea, [contenteditable=true]')) return
      const button = target?.closest('button')
      if (event.key === 'Enter' && !button) {
        event.preventDefault()
        enter('key')
      } else if (!started.current && event.key.length === 1 && !(button && event.key === ' ')) {
        click('key', event.key)
        room.current?.key(event.key.toUpperCase())
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [click, enter])

  const enterFromRoom = useRef(enter)
  enterFromRoom.current = enter

  useEffect(() => {
    try {
      const selected = restoreSwitch(localStorage.getItem(SOUND_KEY))
      soundProfile.current = selected
      setKeySwitch(selected)
    } catch { /* storage is optional */ }
    preloadKeySample(soundProfile.current)
    return () => {
      window.clearTimeout(timer.current)
      switchFeedback.current?.cancel()
    }
  }, [])

  useEffect(() => {
    const node = canvas.current
    if (!node || matchMedia('(prefers-reduced-motion: reduce)').matches) { setMode('static'); return }
    const controller = new AbortController()
    const fallback = () => {
      controller.abort()
      room.current = undefined
      if (!started.current) setMode('static')
    }
    const deadline = window.setTimeout(fallback, 9000)
    cancelLoad.current = () => { window.clearTimeout(deadline); controller.abort() }
    void import('./room').then(async ({ mountRoom }) => {
      if (controller.signal.aborted || started.current) return
      const instance = await mountRoom(node, { signal: controller.signal, enter: () => enterFromRoom.current(), sound: click, lost: fallback })
      if (!instance) return
      if (controller.signal.aborted || started.current) { instance.dispose(); return }
      window.clearTimeout(deadline)
      room.current = instance
      setMode('live')
    }).catch(fallback)
    return () => { cancelLoad.current(); room.current = undefined }
  }, [click])

  const previewSwitch = (selected: KeySwitch) => {
    soundProfile.current = selected
    setKeySwitch(selected)
    try { localStorage.setItem(SOUND_KEY, selected) } catch { /* storage is optional */ }
    preloadKeySample(selected)
    click('key')
    room.current?.key('Q')
  }

  const press = (event: ReactPointer<SVGPolygonElement>, kind: 'key' | 'mouse', label?: string) => {
    if (started.current || event.button !== 0 && !(kind === 'mouse' && event.button === 2)) return
    click(kind, label)
    switchFeedback.current?.cancel()
    switchFeedback.current = event.currentTarget.animate([{ opacity: 1 }, { opacity: 1, offset: .42 }, { opacity: 0 }], { duration: 175 })
    if (label === 'Enter') enter()
  }

  const activeSwitch = KEY_SWITCHES.find(option => option.id === keySwitch)!

  return (
    <main ref={surface} className={`pc-entry${entering ? ' pc-entering' : ''} pc-${mode}`} aria-label="Lewis 2000 startup" style={{ '--entry-duration': `${RUN_MS}ms` } as CSSProperties}
      onAnimationEnd={(event) => { if (event.target === event.currentTarget && entering) finish() }}>
      <div className="pc-scene" ref={scene} aria-hidden={mode !== 'static'} inert={mode !== 'static'}>
        <img className="pc-render" src={mode === 'static' ? '/entry/retro-pc.webp' : undefined} width={3840} height={2240} fetchPriority="high" alt="" draggable={false} />
        <button type="button" className="pc-screen" onClick={() => enter('mouse')} aria-label="Enter the Lewis 2000 desktop" aria-disabled={entering}>
          <span aria-hidden="true"><BootCard starting={entering} /></span>
        </button>
        <svg className="pc-inputs" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {geometry.keys.map(({ label, shape, depth }, i) => (
            <polygon key={i} data-key={label || 'blank'} points={polygon(shape)} style={{ '--depth': depth - geometry.pivot } as CSSProperties}
              onPointerUp={(event) => press(event, 'key', label)} />
          ))}
          {geometry.mouse.map(({ shape, depth }, i) => (
            <polygon key={i} data-mouse={i === 0 ? 'left' : 'right'} points={polygon(shape)} style={{ '--depth': depth - geometry.pivot } as CSSProperties}
              onPointerUp={(event) => press(event, 'mouse')} onContextMenu={(event) => event.preventDefault()} onDoubleClick={() => enter()} />
          ))}
        </svg>
        <button type="button" className="pc-power" style={pin(geometry.power)} onClick={() => enter('power')} aria-label="Power on Lewis 2000" aria-disabled={entering} />
        <button type="button" className="pc-power pc-tower-power" style={pin(geometry.towerPower)} onClick={() => enter('power')} aria-label="Power on from the tower" aria-disabled={entering} />
      </div>
      <canvas ref={canvas} className="pc-room" aria-hidden="true" />
      {mode !== 'loading' && !entering && <div className="pc-room-guide">
        <section className="pc-switch-deck" aria-label="键盘轴声">
          <div className="pc-switch-heading">
            <span className="pc-switch-plaque" title="键盘轴声">SWITCH LAB</span>
            <span className="pc-switch-readout" aria-live="polite"><i aria-hidden="true" />{activeSwitch.name}</span>
          </div>
          <div className="pc-switch-bank">
            {KEY_SWITCHES.map(option => <button key={option.id} type="button" className="pc-keycap" data-color={option.color}
              aria-label={option.name} aria-pressed={keySwitch === option.id} title={option.name}
              onClick={() => previewSwitch(option.id)}><span>{option.label}</span></button>)}
          </div>
        </section>
        <nav className="pc-room-actions" aria-label="Room controls">
          {live && <>
            <button type="button" onClick={() => room.current?.reset()} title="Reset camera view" aria-label="Reset view"><span aria-hidden="true">⌖</span> View</button>
            <button type="button" onClick={() => room.current?.spinGlobe()} title="Spin the globe" aria-label="Spin the globe"><span aria-hidden="true">⟳</span> Globe</button>
          </>}
          <button type="button" className="pc-room-enter" onClick={() => enter('key')}><span aria-hidden="true">↵</span> <span className="pc-enter-label">Enter</span><span className="pc-enter-label-touch">Start</span></button>
        </nav>
      </div>}
    </main>
  )
}
