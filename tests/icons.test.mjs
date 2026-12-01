import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from './helpers.mjs'

const { iconSrc, iconNames, gridToSvg, Painter } = load(`
  export { iconSrc, iconNames } from './src/os/icons/icons.ts'
  export { gridToSvg } from './src/os/icons/pixel.ts'
  export { Painter } from './src/os/icons/painter.ts'
`)

test('every icon renders at 16px and 32px as a crisp SVG data URI', () => {
  for (const name of iconNames) {
    for (const size of [16, 32]) {
      const uri = iconSrc(name, size)
      assert.match(uri, /^data:image\/svg\+xml,/, name)
      const svg = decodeURIComponent(uri.slice(uri.indexOf(',') + 1))
      assert.match(svg, new RegExp(`width="${size}" height="${size}"`), `${name}@${size}`)
      assert.match(svg, /shape-rendering="crispEdges"/)
    }
  }
})

test('gridToSvg merges horizontal runs and skips transparency', () => {
  const svg = gridToSvg(['kk.w', '....'])
  assert.match(svg, /M0 0h2v1h-2z/)
  assert.match(svg, /fill="#ffffff"/)
  assert.doesNotMatch(svg, /M2 0/)
})

test('painter outlines shapes with a 1px border at any size', () => {
  const p = new Painter(16)
  p.rect(0, 0, 32, 32, { fill: 'w', outline: 'k' })
  const rows = p.rows()
  assert.equal(rows[0], 'k'.repeat(16))
  assert.equal(rows[8], `k${'w'.repeat(14)}k`)
})
