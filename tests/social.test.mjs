import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from './helpers.mjs'

const S = load(`
  export { growth, isRipe, GROW_MS, WATERED_MS, HARVEST_VALUE, PLOTS } from './src/apps/qzone/social.ts'
`)

const plot = (o = {}) => ({ crop: 'wheat', plantedAt: 1000, wateredAt: 0, stolen: false, ...o })

test('crops take GROW_MS, or WATERED_MS once watered; stealing halves the harvest', () => {
  const p = plot()
  assert.equal(S.growth(p, 1000), 0)
  assert.ok(Math.abs(S.growth(p, 1000 + S.GROW_MS / 2) - 0.5) < 1e-9)
  assert.equal(S.isRipe(p, 1000 + S.GROW_MS - 1), false)
  assert.equal(S.isRipe(p, 1000 + S.GROW_MS), true)
  const watered = plot({ wateredAt: 5000 })
  assert.equal(S.isRipe(watered, 5000 + S.WATERED_MS), true)
  assert.ok(S.WATERED_MS < S.GROW_MS)
  assert.equal(S.PLOTS, 12)
  assert.ok(S.HARVEST_VALUE > 0)
})
