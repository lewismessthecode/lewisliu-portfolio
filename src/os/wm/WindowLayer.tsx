import { useEffect } from 'react'
import { useOs, useSettings, useWm } from '../kernel'
import Window from './Window'
import type { WinInstance } from './store'

/** Animate a caption-coloured bar between the window and its taskbar button (Win98 "animate windows"). */
function zoom(desk: HTMLElement, from: DOMRect, to: DOMRect) {
  const origin = desk.getBoundingClientRect()
  const el = document.createElement('div')
  el.className = 'zoom-rect'
  desk.appendChild(el)
  const frame = (r: DOMRect) => ({
    left: `${r.left - origin.left}px`,
    top: `${r.top - origin.top}px`,
    width: `${r.width}px`,
  })
  const animation = el.animate([frame(from), frame(to)], { duration: 220, easing: 'steps(8, end)', fill: 'forwards' })
  animation.onfinish = () => el.remove()
  animation.oncancel = () => el.remove()
}

function captionRect(desk: HTMLElement, win: WinInstance): DOMRect {
  const el = desk.querySelector<HTMLElement>(`[data-win-id="${win.id}"]`)
  if (el && !el.hidden) {
    const r = el.getBoundingClientRect()
    return new DOMRect(r.left, r.top, r.width, 18)
  }
  const origin = desk.getBoundingClientRect()
  return win.state === 'maximized' || win.restoreTo === 'maximized'
    ? new DOMRect(origin.left, origin.top, origin.width, 18)
    : new DOMRect(origin.left + win.rect.x, origin.top + win.rect.y, win.rect.w, 18)
}

export default function WindowLayer({ desk }: { readonly desk: HTMLElement | null }) {
  const os = useOs()
  const windows = useWm((s) => s.windows)
  const order = useWm((s) => s.order)
  const active = useWm((s) => s.active)
  const animate = useSettings((s) => s.animateWindows)

  useEffect(() => {
    if (!desk) return
    return os.wm.subscribe((next, prev) => {
      for (const win of Object.values(next.windows)) {
        const before = prev.windows[win.id]
        if (!before || before.state === win.state) continue
        const task = document.querySelector<HTMLElement>(`[data-task-id="${win.id}"]`)
        if (win.state === 'minimized') {
          os.sound('minimize')
          if (animate && task) zoom(desk, captionRect(desk, before), task.getBoundingClientRect())
        } else if (before.state === 'minimized') {
          os.sound('restore')
          if (animate && task) zoom(desk, task.getBoundingClientRect(), captionRect(desk, win))
        }
      }
    })
  }, [desk, os, animate])

  return (
    <>
      {Object.values(windows).map((win) => {
        const manifest = os.apps[win.appId]
        if (!manifest) return null
        return (
          <Window
            key={win.id}
            win={win}
            manifest={manifest}
            active={active === win.id}
            z={10 + order.indexOf(win.id)}
            desk={desk}
          />
        )
      })}
    </>
  )
}
