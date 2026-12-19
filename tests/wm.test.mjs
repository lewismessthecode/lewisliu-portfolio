import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load, memoryStorage } from './helpers.mjs'

const { createWm, clampRect } = load(`export { createWm, clampRect } from './src/os/wm/store.ts'`)

const specs = {
  notepad: { title: 'Notepad', defaultSize: { w: 400, h: 300 } },
  ie: { title: 'IE', singleton: true, defaultSize: { w: 600, h: 400 } },
  qq: { title: 'QQ', singleton: true, dockable: true, defaultSize: { w: 230, h: 560 } },
  dlg: { title: 'Dialog', singleton: true, resizable: false, keepSizeOnMobile: true, placement: 'center', defaultSize: { w: 300, h: 200 } },
}
const make = (storage = memoryStorage()) => {
  const wm = createWm((id) => specs[id], storage)
  wm.setDesk(1200, 800)
  return wm
}

test('opening multi-instance apps creates separate windows, topmost is active', () => {
  const wm = make()
  const a = wm.open('notepad')
  const b = wm.open('notepad')
  assert.notEqual(a, b)
  assert.deepEqual(wm.getState().order, [a, b])
  assert.equal(wm.getState().active, b)
})

test('instances with the same key are focused instead of duplicated', () => {
  const wm = make()
  const a = wm.open('notepad', { key: 'C:\\a.txt' })
  wm.open('notepad', { key: 'C:\\b.txt' })
  assert.equal(wm.open('notepad', { key: 'C:\\a.txt' }), a)
  assert.equal(Object.keys(wm.getState().windows).length, 2)
  assert.equal(wm.getState().active, a)
})

test('singletons restore and merge props instead of opening twice', () => {
  const wm = make()
  const id = wm.open('ie', { props: { url: 'one' } })
  wm.minimize(id)
  assert.equal(wm.open('ie', { props: { url: 'two' } }), id)
  const win = wm.getState().windows[id]
  assert.equal(win.state, 'normal')
  assert.equal(win.props.url, 'two')
})

test('minimize hands focus to the next visible window; taskbar click toggles', () => {
  const wm = make()
  const a = wm.open('notepad')
  const b = wm.open('notepad')
  wm.minimize(b)
  assert.equal(wm.getState().active, a)
  wm.taskClick(b)
  assert.equal(wm.getState().windows[b].state, 'normal')
  assert.equal(wm.getState().active, b)
  wm.taskClick(b)
  assert.equal(wm.getState().windows[b].state, 'minimized')
})

test('maximize state survives minimize/restore', () => {
  const wm = make()
  const id = wm.open('notepad')
  wm.toggleMaximize(id)
  wm.minimize(id)
  wm.restore(id)
  assert.equal(wm.getState().windows[id].state, 'maximized')
})

test('non-resizable windows cannot be maximized', () => {
  const wm = make()
  const id = wm.open('dlg')
  wm.toggleMaximize(id)
  assert.equal(wm.getState().windows[id].state, 'normal')
})

test('closing the active window focuses the next one in z-order', () => {
  const wm = make()
  const a = wm.open('notepad')
  const b = wm.open('notepad')
  const c = wm.open('notepad')
  wm.focus(a)
  wm.close(a)
  assert.equal(wm.getState().active, c)
  assert.deepEqual(wm.getState().order, [b, c])
})

test('singleton window rects persist across sessions', () => {
  const storage = memoryStorage()
  const wm1 = make(storage)
  const id = wm1.open('ie')
  wm1.setRect(id, { x: 300, y: 120, w: 640, h: 420 })
  const wm2 = make(storage)
  const id2 = wm2.open('ie')
  assert.deepEqual(wm2.getState().windows[id2].rect, { x: 300, y: 120, w: 640, h: 420 })
})

test('windows open maximized on small screens unless they opt out', () => {
  const wm = make()
  wm.setDesk(390, 760)
  const note = wm.open('notepad')
  const dlg = wm.open('dlg')
  assert.equal(wm.getState().windows[note].state, 'maximized')
  assert.equal(wm.getState().windows[dlg].state, 'normal')
})

test('rects are clamped so the caption stays reachable', () => {
  const r = clampRect({ x: -5000, y: -50, w: 5000, h: 100 }, { w: 800, h: 600 })
  assert.equal(r.w, 800)
  assert.equal(r.y, 0)
  assert.ok(r.x + r.w >= 60)
})

test('dockable windows dock to the top, left or right edge and undock when moved away', () => {
  const wm = make()
  const id = wm.open('qq')
  wm.setRect(id, { x: 500, y: 3, w: 230, h: 560 })
  assert.equal(wm.getState().windows[id].dock, 'top')
  assert.equal(wm.getState().windows[id].rect.y, 0)
  wm.setRect(id, { x: -40, y: 100, w: 230, h: 560 })
  assert.equal(wm.getState().windows[id].dock, 'left')
  assert.equal(wm.getState().windows[id].rect.x, 0)
  wm.setRect(id, { x: 1200 - 228, y: 100, w: 230, h: 560 })
  assert.equal(wm.getState().windows[id].dock, 'right')
  assert.equal(wm.getState().windows[id].rect.x, 1200 - 230)
  wm.setRect(id, { x: 400, y: 200, w: 230, h: 560 })
  assert.equal(wm.getState().windows[id].dock, null)
})

test('ordinary windows never dock, and docking is off on small screens', () => {
  const wm = make()
  const note = wm.open('notepad')
  wm.setRect(note, { x: 0, y: 0, w: 400, h: 300 })
  assert.equal(wm.getState().windows[note].dock, null)
  wm.setDesk(600, 800)
  const qq = wm.open('qq')
  wm.setRect(qq, { x: 100, y: 0, w: 230, h: 560 })
  assert.equal(wm.getState().windows[qq].dock, null)
})

test('Show Desktop minimizes everything, then restores the same windows in z-order', () => {
  const wm = make()
  const a = wm.open('notepad')
  const b = wm.open('notepad')
  const c = wm.open('notepad')
  wm.minimize(c)
  wm.focus(a)
  wm.toggleDesktop()
  assert.ok(Object.values(wm.getState().windows).every((w) => w.state === 'minimized'))
  wm.toggleDesktop()
  assert.equal(wm.getState().windows[a].state, 'normal')
  assert.equal(wm.getState().windows[b].state, 'normal')
  assert.equal(wm.getState().windows[c].state, 'minimized', 'windows minimized before stay minimized')
  assert.equal(wm.getState().active, a, 'previously top window is on top again')
})

test('a desktop QQ-style panel can start docked to the top, then be dragged free', () => {
  const wm = createWm(() => ({ title: 'QQ2008', defaultSize: { w: 232, h: 560 }, dockable: true, initialDock: 'top', placement: 'right', keepSizeOnMobile: true }), null)
  wm.setDesk(1440, 850)
  const id = wm.open('qqpanel')
  assert.equal(wm.getState().windows[id].dock, 'top')
  assert.equal(wm.getState().windows[id].rect.y, 0)
  wm.setDesk(1000, 800)
  const { rect } = wm.getState().windows[id]
  assert.ok(rect.x + rect.w <= 1000)
  wm.setRect(id, { ...rect, x: 180, y: 80 })
  assert.equal(wm.getState().windows[id].dock, null)
})

test('a top-docked default panel remains open on narrow touch layouts', () => {
  const wm = createWm(() => ({ title: 'QQ2008', defaultSize: { w: 232, h: 560 }, dockable: true, initialDock: 'top', placement: 'right', keepSizeOnMobile: true }), null)
  wm.setDesk(390, 730)
  const id = wm.open('qqpanel')
  assert.equal(wm.getState().windows[id].dock, null)
  assert.equal(wm.getState().windows[id].state, 'normal')
})

test('cycling windows restores minimized apps and works in either direction', () => {
  const wm = make()
  assert.equal(wm.cycle(), null)
  const first = wm.open('notepad')
  const second = wm.open('ie')
  wm.minimize(first)
  assert.equal(wm.cycle(), first)
  assert.equal(wm.getState().windows[first].state, 'normal')
  assert.equal(wm.getState().active, first)
  assert.equal(wm.cycle(true), second)
  assert.equal(wm.getState().active, second)
})
