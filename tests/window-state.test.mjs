import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initialDesktopState, reduceDesktop } from '../src/lib/window-state.ts'

test('opening and focusing windows keeps both available', () => {
  const opened = reduceDesktop(initialDesktopState, { type: 'open', id: 'terminal' })
  assert.equal(opened.windows.terminal, 'normal')
  assert.equal(opened.active, 'terminal')
  const focused = reduceDesktop(opened, { type: 'task', id: 'portfolio' })
  assert.equal(focused.active, 'portfolio')
  assert.equal(focused.windows.terminal, 'normal')
})

test('taskbar restores a minimized maximized window and closing returns focus', () => {
  let state = reduceDesktop(initialDesktopState, { type: 'maximize', id: 'portfolio' })
  state = reduceDesktop(state, { type: 'minimize', id: 'portfolio' })
  state = reduceDesktop(state, { type: 'task', id: 'portfolio' })
  assert.equal(state.windows.portfolio, 'maximized')
  state = reduceDesktop(state, { type: 'open', id: 'terminal' })
  state = reduceDesktop(state, { type: 'close', id: 'terminal' })
  assert.equal(state.active, 'portfolio')
  assert.equal(state.windows.terminal, 'closed')
})

test('taskbar toggles the active window and reopens the desktop', () => {
  let state = reduceDesktop(initialDesktopState, { type: 'task', id: 'portfolio' })
  assert.equal(state.windows.portfolio, 'minimized')
  assert.equal(state.active, null)
  state = reduceDesktop(state, { type: 'task', id: 'portfolio' })
  assert.equal(state.windows.portfolio, 'normal')
  assert.equal(state.active, 'portfolio')
})

test('closing a window returns focus to another visible window', () => {
  const opened = reduceDesktop(initialDesktopState, { type: 'open', id: 'resume' })
  assert.equal(opened.active, 'resume')
  const closed = reduceDesktop(opened, { type: 'close', id: 'resume' })
  assert.equal(closed.windows.resume, 'closed')
  assert.equal(closed.active, 'portfolio')
})

test('launches cascade in opening order and raising does not move a window', () => {
  let state = initialDesktopState
  for (const id of ['player', 'resume', 'browser']) state = reduceDesktop(state, { type: 'open', id })
  assert.deepEqual(state.slots, ['portfolio', 'player', 'resume', 'browser'])
  state = reduceDesktop(state, { type: 'focus', id: 'player' })
  assert.deepEqual(state.slots, ['portfolio', 'player', 'resume', 'browser'])
  assert.equal(state.stack.at(-1), 'player')
  state = reduceDesktop(state, { type: 'close', id: 'player' })
  assert.equal(state.active, 'browser')
  assert.equal(state.slots.indexOf('browser'), 3)
})

test('qq and tetris windows participate in window lifecycle', () => {
  let state = reduceDesktop(initialDesktopState, { type: 'open', id: 'qq' })
  assert.equal(state.windows.qq, 'normal')
  assert.equal(state.active, 'qq')
  state = reduceDesktop(state, { type: 'open', id: 'tetris' })
  assert.equal(state.windows.tetris, 'normal')
  assert.equal(state.active, 'tetris')
  state = reduceDesktop(state, { type: 'close', id: 'tetris' })
  assert.equal(state.windows.tetris, 'closed')
  assert.equal(state.active, 'qq')
  state = reduceDesktop(state, { type: 'close', id: 'qq' })
  assert.equal(state.windows.qq, 'closed')
  assert.equal(state.active, 'portfolio')
})
