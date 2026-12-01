import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from './helpers.mjs'

const { levelForDays, daysForLevel, iconsForLevel, daysToNextLevel } = load(`export * from './src/lib/qq-level.ts'`)

test('level thresholds follow L × (L + 4) active days', () => {
  assert.equal(levelForDays(0), 0)
  assert.equal(levelForDays(4), 0)
  assert.equal(levelForDays(5), 1)
  assert.equal(levelForDays(12), 2)
  assert.equal(levelForDays(21), 3)
  assert.equal(levelForDays(32), 4)
  assert.equal(levelForDays(221), 13)
  assert.equal(daysForLevel(13), 221)
  assert.equal(daysToNextLevel(221), daysForLevel(14) - 221)
})

test('icons decompose into crowns, suns, moons and stars', () => {
  assert.deepEqual(iconsForLevel(0), [])
  assert.deepEqual(iconsForLevel(1), ['star'])
  assert.deepEqual(iconsForLevel(4), ['moon'])
  assert.deepEqual(iconsForLevel(16), ['sun'])
  assert.deepEqual(iconsForLevel(19), ['sun', 'star', 'star', 'star'])
  assert.deepEqual(iconsForLevel(64), ['king'])
  assert.deepEqual(iconsForLevel(54), ['sun', 'sun', 'sun', 'moon', 'star', 'star'])
  // 54 = 3×16 + 1×4 + 2
  assert.equal(iconsForLevel(54).length, 6)
})
