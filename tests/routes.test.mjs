import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from './helpers.mjs'

const routes = load(`export { lewisUrlFromPath, pathFromLewisUrl, displayLewisUrl, normalizeLewisInput } from './src/lib/site-routes.ts'`)
const { homeWindowRect } = load(`export { homeWindowRect } from './src/os/home-rect.ts'`)

test('project and home paths round-trip through lewis:// URLs', () => {
  assert.equal(routes.lewisUrlFromPath('/'), 'lewis://home')
  assert.equal(routes.lewisUrlFromPath('/projects/bioinfoflow'), 'lewis://projects/bioinfoflow')
  assert.equal(routes.pathFromLewisUrl('lewis://home'), '/')
  assert.equal(routes.pathFromLewisUrl('lewis://projects/binna'), '/projects/binna')
  assert.equal(routes.pathFromLewisUrl('lewis://search'), null)
})

test('typed addresses accept both old .htm links and real project paths', () => {
  assert.equal(routes.normalizeLewisInput('https://lewisliu.space/projects/folio'), 'lewis://projects/folio')
  assert.equal(routes.normalizeLewisInput('http://www.lewisliu.space/projects/loadout.htm'), 'lewis://projects/loadout')
  assert.equal(routes.normalizeLewisInput('/projects/binna'), 'lewis://projects/binna')
  assert.equal(routes.displayLewisUrl('lewis://projects/bioinfoflow'), 'https://lewisliu.space/projects/bioinfoflow')
})

test('home window grows with the desktop and leaves room for icons', () => {
  const wide = homeWindowRect(1920, 1040)
  assert.ok(wide.w >= 1700, 'large screens use most of the desk width')
  assert.ok(wide.h >= 1000, 'large screens use most of the desk height')
  assert.ok(wide.x >= 90, 'desktop icons stay visible')
  const laptop = homeWindowRect(1440, 860)
  assert.ok(laptop.w > 820, '1440-wide desks are larger than the old fixed window')
  assert.ok(laptop.h > 600)
})
