import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointer } from 'react'
import { playPhysicalClick, scheduleEntryChime } from '../sounds'
import BootCard from './BootCard'
import geometry from './hotspots.json'
import type { mountRoom } from './room'
import './retro-pc.css'

const RUN_MS = 1320
const screen = { x: 42.52, y: 48.22, w: 26.2, h: 29.3 }
const polygon = (points: number[][]) => points.map((p) => p.join(',')).join(' ')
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
  const [live, setLive] = useState(false)
  const room = useRef<Awaited<ReturnType<typeof mountRoom>>>(undefined)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLElement>(null)
  const switchFeedback = useRef<Animation | null>(null)

  const click = useCallback((kind: 'key' | 'mouse' | 'power') => {
    const { sound, volume } = getAudio()
    if (sound) playPhysicalClick(kind, volume)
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
    if (kind) click(kind)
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
  }, [click, finish, getAudio, startupFile])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      if (event.key === 'Enter' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault()
        enter('key')
      } else if (!started.current && event.key.length === 1 && !(event.target instanceof HTMLButtonElement)) {
        click('key')
        room.current?.key(event.key.toUpperCase())
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.clearTimeout(timer.current)
      switchFeedback.current?.cancel()
    }
  }, [click, enter])

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const node = canvas.current
    if (!node) return
    const controller = new AbortController()
    void import('./room').then(async ({ mountRoom }) => {
      if (controller.signal.aborted || started.current) return
      const instance = await mountRoom(node, { signal: controller.signal, enter: () => enter(), sound: click,
        lost: () => { room.current = undefined; setLive(false) } })
      if (!instance) return
      if (controller.signal.aborted || started.current) { instance.dispose(); return }
      room.current = instance
      setLive(true)
    }).catch(() => { /* Keep the rendered image and its original controls if the live model fails. */ })
    return () => { controller.abort(); room.current = undefined }
  }, [enter, click])

  const press = (event: ReactPointer<SVGPolygonElement>, kind: 'key' | 'mouse', isEnter = false) => {
    if (started.current || event.button !== 0 && !(kind === 'mouse' && event.button === 2)) return
    click(kind)
    switchFeedback.current?.cancel()
    switchFeedback.current = event.currentTarget.animate([{ opacity: 1 }, { opacity: 1, offset: .42 }, { opacity: 0 }], { duration: 175 })
    if (isEnter) enter()
  }

  return (
    <main ref={surface} className={`pc-entry${entering ? ' pc-entering' : ''}${live ? ' pc-live' : ''}`} aria-label="Lewis 2000 startup" style={{ '--entry-duration': `${RUN_MS}ms` } as CSSProperties}
      onAnimationEnd={(event) => { if (event.target === event.currentTarget && entering) finish() }}>
      <div className="pc-scene" ref={scene} aria-hidden={live} inert={live}>
        <img className="pc-render" src="/entry/retro-pc.webp" width={3840} height={2240} fetchPriority="high" alt="" draggable={false} />
        <button type="button" className="pc-screen" onClick={() => enter('mouse')} aria-label="Enter the Lewis 2000 desktop" aria-disabled={entering}>
          <span aria-hidden="true"><BootCard starting={entering} /></span>
        </button>
        <svg className="pc-inputs" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {geometry.keys.map(({ label, shape, depth }, i) => (
            <polygon key={i} data-key={label || 'blank'} points={polygon(shape)} style={{ '--depth': depth - geometry.pivot } as CSSProperties}
              onPointerUp={(event) => press(event, 'key', label === 'Enter')} />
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
      {live && !entering && <div className="pc-room-guide">
        <span><b>LOOK AROUND</b><small>Drag to change your view</small></span>
        <button type="button" onClick={() => room.current?.reset()} title="Reset camera view">Reset view</button>
        <button type="button" className="pc-room-enter" onClick={() => enter('key')}>Enter <span aria-hidden="true">↵</span></button>
      </div>}
    </main>
  )
}
