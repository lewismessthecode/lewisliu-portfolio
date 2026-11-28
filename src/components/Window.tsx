import { useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import { useDesktop, type WindowId } from '../lib/desktop-context'
import { windowFrameStyle } from '../lib/cascade-frame'
import { isVisible } from '../lib/window-state'
import AppIcon from './AppIcon'

export default function Window({
  id,
  title,
  icon,
  cascadeSlot,
  cascadeCount,
  layer,
  frameless = false,
  children,
}: {
  readonly id: WindowId
  readonly title: string
  readonly icon: string
  readonly cascadeSlot: number
  readonly cascadeCount: number
  readonly layer: number
  readonly frameless?: boolean
  readonly children: ReactNode
}) {
  const { windows, activeWindow, showingDesktop, focusWindow, minimizeWindow, maximizeWindow, closeWindow } =
    useDesktop()
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null)
  const resize = useRef<{ x: number; y: number; width: number; height: number } | null>(null)
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null)
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)
  const status = windows[id]
  const maximized = status === 'maximized'
  const hidden = showingDesktop || !isVisible(status)

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    focusWindow(id)
    if (maximized || event.pointerType !== 'mouse' || (event.target instanceof Element && event.target.closest('button, input, select, textarea, a')))
      return
    if (frameless && (!(event.target instanceof Element) || !event.target.closest('[data-window-drag]'))) {
      return
    }
    const rect = ref.current?.getBoundingClientRect()
    const parent = ref.current?.parentElement?.getBoundingClientRect()
    if (!rect || !parent) return
    drag.current = { x: event.clientX, y: event.clientY, left: rect.left - parent.left, top: rect.top - parent.top }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !ref.current?.parentElement) return
    const parent = ref.current.parentElement.getBoundingClientRect()
    const rect = ref.current.getBoundingClientRect()
    setPosition({
      left: Math.max(0, Math.min(parent.width - rect.width, drag.current.left + event.clientX - drag.current.x)),
      top: Math.max(0, Math.min(parent.height - rect.height, drag.current.top + event.clientY - drag.current.y)),
    })
  }

  const onResizeDown = (event: PointerEvent<HTMLDivElement>) => {
    event.stopPropagation()
    focusWindow(id)
    if (maximized || event.pointerType !== 'mouse') return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    resize.current = { x: event.clientX, y: event.clientY, width: rect.width, height: rect.height }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onResizeMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!resize.current || !ref.current?.parentElement) return
    const parent = ref.current.parentElement.getBoundingClientRect()
    const rect = ref.current.getBoundingClientRect()
    const maxWidth = Math.max(280, parent.right - rect.left - 2)
    const maxHeight = Math.max(220, parent.bottom - rect.top - 2)
    setSize({
      width: Math.max(280, Math.min(maxWidth, resize.current.width + event.clientX - resize.current.x)),
      height: Math.max(220, Math.min(maxHeight, resize.current.height + event.clientY - resize.current.y)),
    })
  }

  const frameStyle = windowFrameStyle({
    cascadeSlot,
    cascadeCount,
    dragged: status === 'closed' ? null : position,
    maximized,
  })

  const customSizeStyle =
    !maximized && status !== 'closed' && size !== null ? { width: size.width, height: size.height } : undefined

  return (
    <div
      ref={ref}
      className={`desktop-window desktop-window--${id}${frameless ? ' desktop-window--frameless' : ' win98-window'}${maximized ? ' desktop-window--maximized' : ''}${activeWindow === id ? ' desktop-window--active' : ''}`}
      style={{ ...frameStyle, ...customSizeStyle, zIndex: layer }}
      hidden={hidden}
      onPointerDown={frameless ? onPointerDown : () => focusWindow(id)}
      onPointerMove={frameless ? onPointerMove : undefined}
      onPointerUp={frameless ? () => { drag.current = null } : undefined}
      onPointerCancel={frameless ? () => { drag.current = null } : undefined}
      onFocusCapture={() => focusWindow(id)}
    >
      {!frameless && (
        <div
          className="win98-titlebar"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => {
            drag.current = null
          }}
          onPointerCancel={() => {
            drag.current = null
          }}
          onDoubleClick={(event) => {
            if (!(event.target instanceof Element) || !event.target.closest('button')) maximizeWindow(id)
          }}
        >
          <AppIcon id={id} iconClass={icon} />
          <span className="win98-titlebar-title">{title}</span>
          <div className="win98-titlebar-buttons">
            <button
              className="win98-btn win98-btn-minimize"
              type="button"
              aria-label={`Minimize ${title}`}
              onClick={() => minimizeWindow(id)}
            >
              <span className="win98-caption-glyph" aria-hidden="true" />
            </button>
            <button
              className={`win98-btn ${maximized ? 'win98-btn-restore' : 'win98-btn-maximize'}`}
              type="button"
              aria-label={`${maximized ? 'Restore' : 'Maximize'} ${title}`}
              onClick={() => maximizeWindow(id)}
            >
              <span className="win98-caption-glyph" aria-hidden="true" />
            </button>
            <button
              className="win98-btn win98-btn-close"
              type="button"
              aria-label={`Close ${title}`}
              onClick={() => {
                setPosition(null)
                setSize(null)
                closeWindow(id)
              }}
            >
              <span className="win98-caption-glyph" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      {children}
      {!maximized && !frameless && (
        <div
          className="win98-resize-handle"
          aria-hidden="true"
          onPointerDown={onResizeDown}
          onPointerMove={onResizeMove}
          onPointerUp={() => {
            resize.current = null
          }}
          onPointerCancel={() => {
            resize.current = null
          }}
        />
      )}
    </div>
  )
}
