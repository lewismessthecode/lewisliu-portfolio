export const windows = ['portfolio', 'resume', 'terminal', 'readme', 'minesweeper', 'snake', 'tetris', 'settings', 'player', 'browser', 'explorer', 'qq'] as const
export type WindowId = (typeof windows)[number]
export type WindowState = 'closed' | 'normal' | 'minimized' | 'maximized' | 'minimized-maximized'
export type DesktopState = {
  windows: Record<WindowId, WindowState>
  slots: readonly (WindowId | null)[]
  stack: readonly WindowId[]
  active: WindowId | null
}
export type WindowAction = { type: 'open' | 'focus' | 'minimize' | 'maximize' | 'close' | 'task'; id: WindowId } | { type: 'reset' }

export const initialDesktopState: DesktopState = {
  windows: { portfolio: 'normal', terminal: 'closed', resume: 'closed', readme: 'closed', minesweeper: 'closed', snake: 'closed', tetris: 'closed', settings: 'closed', player: 'closed', browser: 'closed', explorer: 'closed', qq: 'closed' },
  slots: ['portfolio'],
  stack: ['portfolio'],
  active: 'portfolio',
}
export const isVisible = (state: WindowState) => state === 'normal' || state === 'maximized'
const restored = (state: WindowState): WindowState => state === 'minimized-maximized' ? 'maximized' : isVisible(state) ? state : 'normal'

function raise(state: DesktopState, id: WindowId, status: WindowState): DesktopState {
  if (state.active === id && state.windows[id] === status) return state
  return {
    ...state,
    windows: { ...state.windows, [id]: status },
    active: id,
    stack: [...state.stack.filter((item) => item !== id), id],
  }
}

export function reduceDesktop(state: DesktopState, action: WindowAction): DesktopState {
  if (action.type === 'reset') return initialDesktopState
  const { id, type } = action
  const current = state.windows[id]
  if (type === 'open' || (type === 'task' && !isVisible(current))) {
    if (current !== 'closed') return raise(state, id, restored(current))
    const slots = state.slots.length < windows.length
      ? [...state.slots, id]
      : state.slots.map((item, index) => index === state.slots.indexOf(null) ? id : item)
    return raise({ ...state, slots }, id, 'normal')
  }
  if (!isVisible(current) && (type !== 'close' || current === 'closed')) return state
  if (type === 'focus' || (type === 'task' && state.active !== id)) return raise(state, id, current)
  if (type === 'maximize') return raise(state, id, current === 'maximized' ? 'normal' : 'maximized')

  const closing = type === 'close'
  const statuses = { ...state.windows, [id]: closing ? 'closed' as const : current === 'maximized' ? 'minimized-maximized' as const : 'minimized' as const }
  const stack = closing ? state.stack.filter((item) => item !== id) : state.stack
  return {
    windows: statuses,
    slots: closing ? state.slots.map((item) => item === id ? null : item) : state.slots,
    active: stack.findLast((item) => isVisible(statuses[item])) ?? null,
    stack,
  }
}
