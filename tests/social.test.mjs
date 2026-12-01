import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from './helpers.mjs'

const S = load(`
  export * from './src/apps/qzone/social.ts'
`)

const plot = (o = {}) => ({ crop: 'wheat', plantedAt: 1000, wateredAt: 0, stolen: false, ...o })

test('crops take GROW_MS, or WATERED_MS once watered', () => {
  const p = plot()
  assert.equal(S.growth(p, 1000), 0)
  assert.ok(Math.abs(S.growth(p, 1000 + S.GROW_MS / 2) - 0.5) < 1e-9)
  assert.equal(S.isRipe(p, 1000 + S.GROW_MS - 1), false)
  assert.equal(S.isRipe(p, 1000 + S.GROW_MS), true)
  const watered = plot({ wateredAt: 5000 })
  assert.equal(S.isRipe(watered, 1000 + S.WATERED_MS), true)
  assert.ok(S.WATERED_MS < S.GROW_MS)
  assert.equal(S.PLOTS, 18)
  assert.ok(S.HARVEST_VALUE > 0)
  assert.equal(S.isRipe(plot({ withered: true }), 1e12), false)
})

test('growth stages, pests and yield', () => {
  const p = plot({ weeds: 1, bugs: 1, stolenN: 2 })
  assert.equal(S.stage(p, 1000), 0)
  assert.equal(S.stage(p, 1000 + S.GROW_MS / 2), 2)
  assert.equal(S.stage(p, 1000 + S.GROW_MS), 4)
  assert.equal(S.pestsVisible(p, 1000), false)
  assert.equal(S.pestsVisible(p, 1000 + S.GROW_MS / 2), true)
  assert.equal(S.fruitsLeft(p), S.CROPS.wheat.yield - 4)
  assert.equal(S.fruitsLeft(plot({ weeds: 9 })), 1)
})

test('farm levels follow 100·L·(L+1)', () => {
  assert.equal(S.farmLevel(0), 0)
  assert.equal(S.farmLevel(199), 0)
  assert.equal(S.farmLevel(200), 1)
  assert.equal(S.farmLevel(600), 2)
  assert.equal(S.expForLevel(3), 1200)
})

test('plant → water → harvest → hoe cycle and selling', () => {
  S.update({ coins: 100, exp: 0, plots: Array.from({ length: S.PLOTS }, () => ({ crop: null, plantedAt: 0, wateredAt: 0, stolen: false })), seeds: { wheat: 1 }, barn: {} })
  assert.equal(S.plant(0, 'carrot').ok, false)
  assert.equal(S.plant(0, 'wheat', () => 0.99).ok, true)
  assert.equal(S.socialStore.getState().seeds.wheat, 0)
  assert.equal(S.plant(0, 'wheat').ok, false)
  assert.equal(S.water(0).ok, true)
  assert.equal(S.water(0).ok, false)
  const st = S.socialStore.getState()
  const plots = st.plots.slice()
  plots[0] = { ...plots[0], plantedAt: Date.now() - S.GROW_MS }
  S.update({ plots })
  const h = S.harvest(0)
  assert.equal(h.ok, true)
  assert.equal(S.socialStore.getState().barn.wheat, S.CROPS.wheat.yield)
  assert.equal(S.plant(0, 'wheat').ok, false, 'withered plot needs the hoe')
  assert.equal(S.hoe(0).ok, true)
  const before = S.socialStore.getState().coins
  assert.equal(S.sellAll().ok, true)
  assert.equal(S.socialStore.getState().coins, before + S.CROPS.wheat.yield * S.CROPS.wheat.price)
  assert.ok(S.socialStore.getState().exp > 0)
})

test("friends' farms are deterministic and can be raided once per cooldown", () => {
  const now = Date.now()
  const a = S.friendPlots('xingkong', now)
  const b = S.friendPlots('xingkong', now)
  assert.deepEqual(a.map((p) => p.crop), b.map((p) => p.crop))
  const i = a.findIndex((p) => S.isRipe(p, now))
  assert.ok(i >= 0)
  assert.equal(S.stealFrom('xingkong', '星空女神', i, () => 0.9).ok, true)
  assert.equal(S.stealFrom('xingkong', '星空女神', i, () => 0.9).ok, false)
  assert.equal(S.friendPlots('xingkong', now)[i].stolen, true)
})
