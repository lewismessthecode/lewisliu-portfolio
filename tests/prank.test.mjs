import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from './helpers.mjs'

const { clickStage, staggerLayout, makeBoxes, PRANK_MESSAGES } = load(`export { clickStage, staggerLayout, makeBoxes, PRANK_MESSAGES } from './src/os/shell/prank-logic.ts'`)

test('the third OK reveals the way out; after that it exits', () => {
  assert.equal(clickStage(0), 'dismiss')
  assert.equal(clickStage(1), 'dismiss')
  assert.equal(clickStage(2), 'reveal')
  assert.equal(clickStage(3), 'exit')
  assert.equal(clickStage(9), 'exit')
})

test('boxes are staggered and stay inside the desk', () => {
  const desk = { w: 1024, h: 740 }
  const layout = staggerLayout(25, desk)
  assert.equal(layout.length, 25)
  const seen = new Set(layout.map((p) => `${p.x},${p.y}`))
  assert.ok(seen.size > 10, 'positions are mostly distinct')
  for (const p of layout) {
    assert.ok(p.x >= 0 && p.x <= desk.w - 300)
    assert.ok(p.y >= 0 && p.y <= desk.h - 160)
  }
})

test('makeBoxes is deterministic and cycles real period error messages', () => {
  const a = makeBoxes(25, { w: 1024, h: 740 })
  const b = makeBoxes(25, { w: 1024, h: 740 })
  assert.deepEqual(a, b)
  assert.equal(a.length, 25)
  const titles = new Set(a.map((x) => x.title))
  assert.ok(titles.size >= 8, 'varied messages')
  assert.ok(a.some((x) => /VBRUN300/.test(x.text)))
  assert.equal(PRANK_MESSAGES.length, 16)
})
