import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { iconSrc } from '../icons/icons'
import { runCloseGuard, useOs, useSettings, type AppManifest, type AppProps } from '../kernel'
import { Menu, type MenuEntry } from '../ui/Menu'
import type { Rect, WinInstance } from './store'

type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'
const EDGES: Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']

const componentCache = new Map<string, ComponentType<AppProps>>()
function appComponent(manifest: AppManifest): ComponentType<AppProps> {
  if (manifest.component) return manifest.component
  let component = componentCache.get(manifest.id)
  if (!component) {
    component = lazy(manifest.load)
    componentCache.set(manifest.id, component)
  }
  return component
}

interface Gesture {
  kind: 'move' | Edge
  startX: number
  startY: number
  rect: Rect
  moved: boolean
}

function applyGesture(g: Gesture, dx: number, dy: number, min: { w: number; h: number }): Rect {
  const r = { ...g.rect }
  if (g.kind === 'move') return { ...r, x: r.x + dx, y: r.y + dy }
  if (g.kind.includes('e')) r.w = Math.max(min.w, g.rect.w + dx)
  if (g.kind.includes('s')) r.h = Math.max(min.h, g.rect.h + dy)
  if (g.kind.includes('w')) {
    r.w = Math.max(min.w, g.rect.w - dx)
    r.x = g.rect.x + g.rect.w - r.w
  }
  if (g.kind.includes('n')) {
    r.h = Math.max(min.h, g.rect.h - dy)
    r.y = g.rect.y + g.rect.h - r.h
  }
  return r
}

export const WINDOW_INTERACTIVE = 'button, input, select, textarea, a, [contenteditable], [data-no-drag]'

const maximizedOrNull = (state: WinInstance['state']) => state === 'maximized'

export default function Window({
  win,
  manifest,
  active,
  z,
  desk,
}: {
  readonly win: WinInstance
  readonly manifest: AppManifest
  readonly active: boolean
  readonly z: number
  readonly desk: HTMLElement | null
}) {
  const os = useOs()
  const { wm } = os
  const dragFull = useSettings((s) => s.dragFullWindows)
  const ref = useRef<HTMLDivElement>(null)
  const gesture = useRef<Gesture | null>(null)
  const [live, setLive] = useState<Rect | null>(null)
  const [outline, setOutline] = useState<Rect | null>(null)
  const [sysMenu, setSysMenu] = useState<{ x: number; y: number } | null>(null)
  const [shaking, setShaking] = useState(false)
  // QQ-style edge docking: "tucked" = slid out of view, leaving a 4px sliver on the screen edge.
  const [tucked, setTucked] = useState(false)
  const hideTimer = useRef(0)
  const dock = maximizedOrNull(win.state) ? null : win.dock

  const scheduleTuck = (delay = 500) => {
    window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(() => {
      const el = ref.current
      const focused = document.activeElement
      if (el?.matches(':hover') || gesture.current) return
      // Stay open while typing in it or while one of its menus is open.
      if (el && focused && el.contains(focused) && /^(INPUT|TEXTAREA|SELECT)$/.test(focused.tagName)) return
      if (document.querySelector('.menu')) return scheduleTuck(400)
      setTucked(true)
    }, delay)
  }

  useEffect(() => {
    if (!dock) {
      window.clearTimeout(hideTimer.current)
      setTucked(false)
      return
    }
    scheduleTuck(900)
    // Touch / pen: tap elsewhere to tuck it away again.
    const onDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) scheduleTuck(0)
    }
    document.addEventListener('pointerdown', onDown, true)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      window.clearTimeout(hideTimer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dock])
  const Component = appComponent(manifest)
  const chrome = manifest.chrome ?? 'win98'
  const maximized = win.state === 'maximized'
  const minimized = win.state === 'minimized'
  const resizable = manifest.resizable !== false && chrome !== 'dialog'
  const min = manifest.minSize ?? { w: 160, h: 80 }

  useEffect(() => {
    if (!win.shake) return
    setShaking(true)
    const timer = window.setTimeout(() => setShaking(false), 560)
    return () => window.clearTimeout(timer)
  }, [win.shake])

  const begin = (kind: Gesture['kind'], event: RPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || maximized) return
    // Never capture presses on caption buttons / controls: capturing retargets their click to the title bar.
    if ((event.target as Element).closest(WINDOW_INTERACTIVE) || (event.target as Element).closest('.title-bar-icon')) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const box = ref.current?.getBoundingClientRect()
    const rect = box ? { ...win.rect, w: Math.round(box.width), h: Math.round(box.height) } : win.rect
    gesture.current = { kind, startX: event.clientX, startY: event.clientY, rect, moved: false }
  }

  const move = (event: RPointerEvent<HTMLElement>) => {
    const g = gesture.current
    if (!g) return
    const dx = event.clientX - g.startX
    const dy = event.clientY - g.startY
    if (!g.moved && Math.abs(dx) + Math.abs(dy) < 3) return
    g.moved = true
    const next = applyGesture(g, dx, dy, min)
    const bounded = { ...next, y: Math.max(0, next.y) }
    if (dragFull || event.pointerType !== 'mouse') setLive(bounded)
    else setOutline(bounded)
  }

  const end = (event: RPointerEvent<HTMLElement>) => {
    const g = gesture.current
    gesture.current = null
    if (!g?.moved) return
    const next = applyGesture(g, event.clientX - g.startX, event.clientY - g.startY, min)
    wm.setRect(win.id, { ...next, y: Math.max(0, next.y) })
    setLive(null)
    setOutline(null)
  }

  const gestureHandlers = (kind: Gesture['kind']) => ({
    onPointerDown: (event: RPointerEvent<HTMLElement>) => begin(kind, event),
    onPointerMove: move,
    onPointerUp: end,
    onPointerCancel: () => {
      gesture.current = null
      setLive(null)
      setOutline(null)
    },
  })

  const titleHandlers = gestureHandlers('move')

  const rect = live ?? win.rect
  const zIndex = dock ? z + 5000 : z
  const style: CSSProperties = maximized
    ? { left: 0, top: 0, right: 0, bottom: 0, zIndex }
    : manifest.autoSize
      ? { left: rect.x, top: rect.y, zIndex }
      : { left: rect.x, top: rect.y, width: rect.w, height: rect.h, zIndex }

  const systemMenu: MenuEntry[] = useMemo(
    () => [
      { label: '&Restore', disabled: !maximized, onSelect: () => wm.toggleMaximize(win.id) },
      { label: 'Mi&nimize', disabled: chrome === 'dialog', onSelect: () => wm.minimize(win.id) },
      { label: 'Ma&ximize', disabled: maximized || !resizable, onSelect: () => wm.toggleMaximize(win.id) },
      'sep',
      { label: '&Close', shortcut: 'Alt+F4', bold: true, onSelect: () => runCloseGuard(win.id) && wm.close(win.id) },
    ],
    [maximized, resizable, chrome, wm, win.id],
  )

  const body: ReactNode = (
    <Suspense fallback={<div className="window-loading" />}>
      <Component win={win} active={active} />
    </Suspense>
  )

  const className = [
    chrome === 'custom' ? 'window custom-chrome' : 'window',
    `app-${manifest.id}`,
    active ? 'is-active' : '',
    maximized ? 'is-maximized' : '',
    shaking ? 'is-shaking' : '',
    dock ? `is-docked dock-${dock}` : '',
    dock && tucked && !live && !outline ? 'is-tucked' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <div
        ref={ref}
        className={className}
        style={style}
        hidden={minimized}
        data-win-id={win.id}
        tabIndex={-1}
        role="dialog"
        aria-label={win.title}
        onPointerDownCapture={() => wm.focus(win.id)}
        onFocusCapture={() => {
          wm.focus(win.id)
          if (!dock) return
          window.clearTimeout(hideTimer.current)
          setTucked(false)
        }}
        onBlurCapture={(event) => {
          if (dock && !event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.matches(':hover')) scheduleTuck()
        }}
        onPointerEnter={() => {
          if (!dock) return
          window.clearTimeout(hideTimer.current)
          setTucked(false)
        }}
        onPointerLeave={(event) => {
          if (dock && event.pointerType === 'mouse' && !gesture.current) scheduleTuck()
        }}
        {...(chrome === 'custom'
          ? {
              onPointerDown: (event: RPointerEvent<HTMLDivElement>) => {
                const target = event.target as Element
                if (!target.closest('[data-drag]') || target.closest(WINDOW_INTERACTIVE)) return
                titleHandlers.onPointerDown(event)
              },
              onPointerMove: titleHandlers.onPointerMove,
              onPointerUp: titleHandlers.onPointerUp,
              onPointerCancel: titleHandlers.onPointerCancel,
              onDoubleClick: (event: React.MouseEvent) => {
                const target = event.target as Element
                if (resizable && target.closest('[data-drag]') && !target.closest(WINDOW_INTERACTIVE)) wm.toggleMaximize(win.id)
              },
            }
          : {})}
      >
        {chrome !== 'custom' && (
          <div
            className="title-bar"
            {...titleHandlers}
            onDoubleClick={(event) => {
              if (resizable && !(event.target as Element).closest('button')) wm.toggleMaximize(win.id)
            }}
            onContextMenu={(event) => {
              event.preventDefault()
              setSysMenu({ x: event.clientX, y: event.clientY })
            }}
          >
            {chrome !== 'dialog' && (
              <img
                className="title-bar-icon"
                src={iconSrc(manifest.icon, 16)}
                alt=""
                width={16}
                height={16}
                data-menu-anchor
                onPointerDown={(event) => {
                  event.stopPropagation()
                  const r = event.currentTarget.getBoundingClientRect()
                  setSysMenu(sysMenu ? null : { x: r.left - 2, y: r.bottom + 2 })
                }}
                onDoubleClick={(event) => {
                  event.stopPropagation()
                  wm.close(win.id)
                }}
              />
            )}
            <span className="title-bar-text">{win.title}</span>
            <div className="title-bar-controls">
              {chrome !== 'dialog' && (
                <>
                  <button type="button" className="cap-btn cap-min" aria-label="Minimize" onClick={() => wm.minimize(win.id)} />
                  <button
                    type="button"
                    className={`cap-btn ${maximized ? 'cap-restore' : 'cap-max'}`}
                    aria-label={maximized ? 'Restore' : 'Maximize'}
                    disabled={!resizable}
                    onClick={() => wm.toggleMaximize(win.id)}
                  />
                </>
              )}
              {chrome === 'dialog' && manifest.help && <button type="button" className="cap-btn cap-help" aria-label="Help" />}
              <button type="button" className="cap-btn cap-close" aria-label="Close" onClick={() => runCloseGuard(win.id) && wm.close(win.id)} />
            </div>
          </div>
        )}
        <div className="window-body">{body}</div>
        {resizable && !maximized &&
          EDGES.map((edge) => <div key={edge} className="resize-edge" data-edge={edge} {...gestureHandlers(edge)} />)}
      </div>
      {outline && desk && createPortal(<div className="drag-outline" style={{ left: outline.x, top: outline.y, width: outline.w, height: outline.h }}>
              <i />
              <i />
              <i />
              <i />
            </div>, desk)}
      {sysMenu && <Menu items={systemMenu} x={sysMenu.x} y={sysMenu.y} onClose={() => setSysMenu(null)} />}
    </>
  )
}
