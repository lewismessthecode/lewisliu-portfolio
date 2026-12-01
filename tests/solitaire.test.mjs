import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from './helpers.mjs'

const S = load(`export * from './src/apps/solitaire/game.ts'`)
const card = (suit, rank, up = true) => ({ id: `${suit}${rank}`, suit, rank, up })
const empty = (over = {}) => ({
  stock: [], waste: [], foundations: [[], [], [], []], tableau: [[], [], [], [], [], [], []],
  draw: 1, scoring: 'standard', score: 0, moves: 0, passes: 0, ...over,
})

test('a deal has 28 tableau cards (top ones face up) and 24 in the stock', () => {
  const g = S.deal(42)
  assert.equal(g.tableau.flat().length, 28)
  assert.equal(g.stock.length, 24)
  g.tableau.forEach((pile, i) => {
    assert.equal(pile.length, i + 1)
    assert.ok(pile.at(-1).up)
    assert.ok(pile.slice(0, -1).every((c) => !c.up))
  })
  assert.equal(new Set([...g.stock, ...g.tableau.flat()].map((c) => c.id)).size, 52)
  assert.deepEqual(S.deal(42), S.deal(42), 'seeded deals are reproducible')
})

test('drawing moves one (or three) cards to the waste and recycling costs points', () => {
  let g = S.deal(1, 1)
  g = { ...g, score: 150 }
  const drawn = S.drawStock(g)
  assert.equal(drawn.waste.length, 1)
  assert.ok(drawn.waste[0].up)
  let all = g
  while (all.stock.length) all = S.drawStock(all)
  const recycled = S.drawStock(all)
  assert.equal(recycled.stock.length, 24)
  assert.equal(recycled.score, 50)
  const three = S.drawStock(S.deal(1, 3))
  assert.equal(three.waste.length, 3)
})

test('vegas draw-one allows a single pass through the deck', () => {
  let g = S.deal(3, 1, 'vegas')
  assert.equal(g.score, -52)
  while (g.stock.length) g = S.drawStock(g)
  assert.equal(S.drawStock(g), null)
})

test('tableau accepts alternating colours one rank lower; kings on empty columns', () => {
  assert.ok(S.canPlaceOnTableau(card('H', 6), [card('S', 7)]))
  assert.ok(!S.canPlaceOnTableau(card('D', 6), [card('H', 7)]))
  assert.ok(!S.canPlaceOnTableau(card('C', 5), [card('H', 7)]))
  assert.ok(S.canPlaceOnTableau(card('C', 13), []))
  assert.ok(!S.canPlaceOnTableau(card('C', 12), []))
})

test('moving a run flips the exposed card and scores +5', () => {
  const g = empty({ tableau: [[card('C', 2, false), card('H', 9), card('S', 8)], [card('S', 10)], [], [], [], [], []] })
  const next = S.move(g, { kind: 'tableau', index: 0 }, { kind: 'tableau', index: 1 }, 1)
  assert.deepEqual(next.tableau[1].map((c) => c.id), ['S10', 'H9', 'S8'])
  assert.equal(next.tableau[0].length, 1)
  assert.ok(next.tableau[0][0].up)
  assert.equal(next.score, 5)
  assert.equal(S.move(g, { kind: 'tableau', index: 0 }, { kind: 'tableau', index: 1 }, 0), null, 'face-down cards cannot be picked up')
})

test('foundations build up by suit from the ace; double-click finds the right one', () => {
  const g = empty({ waste: [card('H', 1)], tableau: [[card('H', 2)], [], [], [], [], [], []] })
  const a = S.autoFoundation(g, { kind: 'waste' })
  assert.equal(a.foundations.flat().length, 1)
  assert.equal(a.score, 10)
  const b = S.autoFoundation(a, { kind: 'tableau', index: 0 })
  assert.deepEqual(b.foundations.find((f) => f.length).map((c) => c.id), ['H1', 'H2'])
  assert.equal(S.move(a, { kind: 'foundation', index: a.foundations.findIndex((f) => f.length) }, { kind: 'tableau', index: 1 }), null)
})

test('auto-finish plays everything home and detects the win', () => {
  const tableau = [[], [], [], [], [], [], []]
  for (const [i, suit] of ['S', 'H', 'D', 'C'].entries()) for (let r = 13; r >= 1; r--) tableau[i].push(card(suit, r))
  const g = empty({ tableau })
  assert.ok(S.canAutoFinish(g))
  const done = S.autoPlayAll(g)
  assert.ok(S.isWon(done))
  assert.equal(done.score, 520)
})
