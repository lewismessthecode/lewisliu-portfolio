import { createStore } from 'zustand/vanilla'

export type WinState = 'normal' | 'minimized' | 'maximized'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface WinInstance {
  readonly id: string
  readonly appId: string
  title: string
  rect: Rect
  state: WinState
  /** State to return to when restoring from minimized. */
  restoreTo: 'normal' | 'maximized'
  readonly props: Readonly<Record<string, unknown>>
  /** Incremented to make a window shake (QQ nudge). */
  shake: number
  /** QQ-style edge docking: the window auto-hides into a sliver at this screen edge. */
  dock: Dock
}

export type Dock = 'top' | 'left' | 'right' | null

/** Distance (px) from a screen edge at which a dockable window snaps and docks. */
export const DOCK_SNAP = 6

export interface AppWindowSpec {
  readonly singleton?: boolean
  readonly defaultSize: { readonly w: number; readonly h: number }
  readonly minSize?: { readonly w: number; readonly h: number }
  readonly resizable?: boolean
  /** Window sizes itself to its content (games, dialogs). */
  readonly autoSize?: boolean
  /** Preferred placement; default cascades from the top-left. */
  readonly placement?: 'cascade' | 'center' | 'right'
  readonly title: string
  /** Windows that should never auto-maximize on small screens (dialogs, QQ panels). */
  readonly keepSizeOnMobile?: boolean
  /** Window can dock to the top/left/right screen edge and auto-hide (QQ main panel). */
  readonly dockable?: boolean
  /** Default edge for a new instance. The user can drag it away afterwards. */
  readonly initialDock?: Exclude<Dock, null>
}

/** Which edge (if any) a rect should dock to. */
export function dockFor(rect: Rect, desk: { w: number; h: number }): Dock {
  if (rect.y <= DOCK_SNAP) return 'top'
  if (rect.x <= DOCK_SNAP) return 'left'
  if (rect.x + rect.w >= desk.w - DOCK_SNAP) return 'right'
  return null
}

function alignDock(rect: Rect, dock: Dock, desk: { w: number; h: number }): Rect {
  if (dock === 'top') return { ...rect, x: Math.max(0, Math.min(rect.x, desk.w - rect.w)), y: 0 }
  if (dock === 'left') return { ...rect, x: 0 }
  if (dock === 'right') return { ...rect, x: desk.w - rect.w }
  return rect
}

export interface WmState {
  windows: Record<string, WinInstance>
  /** Z-order, last element is the top-most window. */
  order: string[]
  active: string | null
  desk: { w: number; h: number }
  seq: number
}

export interface OpenOptions {
  readonly props?: Record<string, unknown>
  readonly title?: string
  /** Key that identifies an instance for "focus if already open" (e.g. a file path or buddy id). */
  readonly key?: string
  readonly rect?: Partial<Rect>
}

export const MOBILE_BREAKPOINT = 768
const CASCADE_STEP = 22
const RECTS_KEY = 'l98.rects'

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function clampRect(rect: Rect, desk: { w: number; h: number }, min = { w: 120, h: 60 }): Rect {
  const w = Math.max(min.w, Math.min(rect.w, desk.w))
  const h = Math.max(min.h, Math.min(rect.h, desk.h))
  // Keep at least the caption reachable.
  const x = Math.max(-(w - 60), Math.min(rect.x, desk.w - 60))
  const y = Math.max(0, Math.min(rect.y, desk.h - 24))
  return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }
}

export function createWm(
  getSpec: (appId: string) => AppWindowSpec | undefined,
  storage: Storage | null = safeStorage(),
) {
  const loadRects = (): Record<string, Rect> => {
    try {
      return JSON.parse(storage?.getItem(RECTS_KEY) ?? '{}') as Record<string, Rect>
    } catch {
      return {}
    }
  }
  const saveRect = (appId: string, rect: Rect) => {
    try {
      storage?.setItem(RECTS_KEY, JSON.stringify({ ...loadRects(), [appId]: rect }))
    } catch {
      /* storage full or disabled */
    }
  }

  /** Windows hidden by the last "Show Desktop" click (in z-order), restored by the next one. */
  let hiddenByDesktop: string[] | null = null

  const store = createStore<WmState>(() => ({
    windows: {},
    order: [],
    active: null,
    desk: { w: 1024, h: 740 },
    seq: 0,
  }))
  const { getState, setState } = store

  const isMobile = () => getState().desk.w <= MOBILE_BREAKPOINT

  function topVisible(order: string[], windows: Record<string, WinInstance>): string | null {
    for (let i = order.length - 1; i >= 0; i--) {
      if (windows[order[i]]?.state !== 'minimized') return order[i]
    }
    return null
  }

  function placement(appId: string, spec: AppWindowSpec, override?: Partial<Rect>): Rect {
    const { desk, windows } = getState()
    const remembered = spec.singleton ? loadRects()[appId] : undefined
    const w = override?.w ?? remembered?.w ?? spec.defaultSize.w
    const h = override?.h ?? remembered?.h ?? spec.defaultSize.h
    const siblings = Object.values(windows).filter((win) => win.appId === appId).length
    const count = Object.keys(windows).length
    let x: number
    let y: number
    if (override?.x !== undefined && override?.y !== undefined) {
      x = override.x
      y = override.y
    } else if (remembered && siblings === 0) {
      x = remembered.x
      y = remembered.y
    } else if (spec.placement === 'center') {
      x = (desk.w - w) / 2 + siblings * CASCADE_STEP
      y = (desk.h - h) / 3 + siblings * CASCADE_STEP
    } else if (spec.placement === 'right') {
      x = desk.w - w - 24 - siblings * CASCADE_STEP
      y = 24 + siblings * CASCADE_STEP
    } else {
      const slot = count % 8
      // Leave the two desktop icon columns visible on wide screens.
      x = (desk.w > 980 ? 170 : 24) + slot * CASCADE_STEP
      y = 24 + slot * CASCADE_STEP
    }
    return clampRect({ x, y, w, h }, desk, spec.minSize)
  }

  const api = {
    store,
    getState,
    subscribe: store.subscribe,

    setDesk(w: number, h: number) {
      setState((s) => {
        const windows = { ...s.windows }
        const becameMobile = w <= MOBILE_BREAKPOINT && s.desk.w > MOBILE_BREAKPOINT
        for (const [id, win] of Object.entries(windows)) {
          const spec = getSpec(win.appId)
          const maximize = becameMobile && win.state === 'normal' && !spec?.keepSizeOnMobile
          const desk = { w, h }
          const dock = w <= MOBILE_BREAKPOINT ? null : win.dock
          windows[id] = {
            ...win,
            dock,
            rect: alignDock(clampRect(win.rect, desk, spec?.minSize), dock, desk),
            ...(maximize ? { state: 'maximized' as const, restoreTo: 'maximized' as const } : {}),
          }
        }
        return { desk: { w, h }, windows }
      })
    },

    /** Open an app window; returns the window id. Singletons (or matching keys) are focused instead. */
    open(appId: string, options: OpenOptions = {}): string | null {
      const spec = getSpec(appId)
      if (!spec) return null
      const { windows } = getState()
      const existing = Object.values(windows).find(
        (win) => win.appId === appId && (spec.singleton || (options.key !== undefined && win.props.key === options.key)),
      )
      if (existing) {
        if (options.props) {
          setState((s) => ({
            windows: { ...s.windows, [existing.id]: { ...existing, props: { ...existing.props, ...options.props } } },
          }))
        }
        api.restore(existing.id)
        return existing.id
      }
      const seq = getState().seq + 1
      const id = `${appId}-${seq}`
      const maximize = isMobile() && !spec.keepSizeOnMobile
      const dock = !isMobile() && spec.dockable ? spec.initialDock ?? null : null
      const win: WinInstance = {
        id,
        appId,
        title: options.title ?? spec.title,
        rect: alignDock(placement(appId, spec, options.rect), dock, getState().desk),
        state: maximize ? 'maximized' : 'normal',
        restoreTo: maximize ? 'maximized' : 'normal',
        props: { ...options.props, key: options.key },
        shake: 0,
        dock,
      }
      setState((s) => ({
        seq,
        windows: { ...s.windows, [id]: win },
        order: [...s.order, id],
        active: id,
      }))
      return id
    },

    close(id: string) {
      setState((s) => {
        if (!s.windows[id]) return s
        const windows = { ...s.windows }
        delete windows[id]
        const order = s.order.filter((other) => other !== id)
        return { windows, order, active: s.active === id ? topVisible(order, windows) : s.active }
      })
    },

    closeApp(appId: string) {
      for (const win of Object.values(getState().windows)) if (win.appId === appId) api.close(win.id)
    },

    focus(id: string) {
      const s = getState()
      const win = s.windows[id]
      if (!win || (s.active === id && s.order[s.order.length - 1] === id)) return
      setState({ order: [...s.order.filter((other) => other !== id), id], active: id })
    },

    minimize(id: string) {
      setState((s) => {
        const win = s.windows[id]
        if (!win || win.state === 'minimized') return s
        const windows = {
          ...s.windows,
          [id]: { ...win, state: 'minimized' as const, restoreTo: win.state === 'maximized' ? ('maximized' as const) : ('normal' as const) },
        }
        const order = s.order.filter((other) => other !== id)
        return { windows, active: s.active === id ? topVisible(order, windows) : s.active }
      })
    },

    restore(id: string) {
      const win = getState().windows[id]
      if (!win) return
      if (win.state === 'minimized') {
        setState((s) => ({ windows: { ...s.windows, [id]: { ...win, state: win.restoreTo } } }))
      }
      api.focus(id)
    },

    /** Browser-safe window switcher: existing windows in creation order, including minimized ones. */
    cycle(reverse = false): string | null {
      const { windows, active } = getState()
      const ids = Object.keys(windows)
      if (!ids.length) return null
      const current = active ? ids.indexOf(active) : -1
      const target = ids[current < 0 ? (reverse ? ids.length - 1 : 0) : (current + (reverse ? -1 : 1) + ids.length) % ids.length]
      api.restore(target)
      return target
    },

    toggleMaximize(id: string) {
      const win = getState().windows[id]
      if (!win || getSpec(win.appId)?.resizable === false) return
      const next: WinState = win.state === 'maximized' ? 'normal' : 'maximized'
      setState((s) => ({ windows: { ...s.windows, [id]: { ...win, state: next, restoreTo: next === 'maximized' ? 'maximized' : 'normal' } } }))
      api.focus(id)
    },

    /** Taskbar button behaviour: minimize if it is the active window, otherwise restore & focus. */
    taskClick(id: string) {
      const s = getState()
      const win = s.windows[id]
      if (!win) return
      if (s.active === id && win.state !== 'minimized') api.minimize(id)
      else api.restore(id)
    },

    setRect(id: string, rect: Rect) {
      setState((s) => {
        const win = s.windows[id]
        if (!win) return s
        const spec = getSpec(win.appId)
        let next = clampRect(rect, s.desk, spec?.minSize)
        let dock: Dock = null
        if (spec?.dockable && s.desk.w > MOBILE_BREAKPOINT) {
          dock = dockFor(next, s.desk)
          next = alignDock(next, dock, s.desk)
        }
        if (spec?.singleton) saveRect(win.appId, next)
        return { windows: { ...s.windows, [id]: { ...win, rect: next, dock } } }
      })
    },

    setTitle(id: string, title: string) {
      setState((s) => {
        const win = s.windows[id]
        if (!win || win.title === title) return s
        return { windows: { ...s.windows, [id]: { ...win, title } } }
      })
    },

    setProps(id: string, props: Record<string, unknown>) {
      setState((s) => {
        const win = s.windows[id]
        if (!win) return s
        return { windows: { ...s.windows, [id]: { ...win, props: { ...win.props, ...props } } } }
      })
    },

    shake(id: string) {
      setState((s) => {
        const win = s.windows[id]
        if (!win) return s
        return { windows: { ...s.windows, [id]: { ...win, shake: win.shake + 1 } } }
      })
    },

    minimizeAll() {
      for (const id of Object.keys(getState().windows)) api.minimize(id)
    },

    /** Quick Launch "Show Desktop": minimize everything; a second click brings the same windows back. */
    toggleDesktop() {
      const s = getState()
      const visible = s.order.filter((id) => s.windows[id] && s.windows[id].state !== 'minimized')
      if (visible.length) {
        hiddenByDesktop = visible
        for (const id of visible) api.minimize(id)
      } else if (hiddenByDesktop) {
        for (const id of hiddenByDesktop) if (getState().windows[id]) api.restore(id)
        hiddenByDesktop = null
      }
    },

    closeAll() {
      setState({ windows: {}, order: [], active: null })
    },

    findByApp(appId: string): WinInstance[] {
      return Object.values(getState().windows).filter((win) => win.appId === appId)
    },
  }
  return api
}

export type Wm = ReturnType<typeof createWm>
