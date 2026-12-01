/** Pixel-art helpers: author sprites as character grids, render them to crisp SVG data URIs. */

/** Windows 16-colour palette plus a few system greys. '.' (or ' ') is transparent. */
export const PALETTE: Record<string, string> = {
  k: '#000000',
  m: '#800000',
  e: '#008000',
  o: '#808000',
  n: '#000080',
  p: '#800080',
  t: '#008080',
  s: '#c0c0c0',
  d: '#808080',
  r: '#ff0000',
  G: '#00ff00',
  y: '#ffff00',
  b: '#0000ff',
  f: '#ff00ff',
  a: '#00ffff',
  w: '#ffffff',
  l: '#dfdfdf',
  u: '#1084d0',
  h: '#ffffc0',
  x: '#ffcc99',
  z: '#ff8000',
  B: '#996633',
  c: '#cc9966',
}

export function gridToSvg(rows: readonly string[], palette: Record<string, string> = PALETTE): string {
  const height = rows.length
  const width = Math.max(...rows.map((row) => row.length))
  const paths: Record<string, string[]> = {}
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let run = 1
      while (x + run < row.length && row[x + run] === ch) run++
      if (ch !== '.' && ch !== ' ') {
        const color = palette[ch]
        if (!color) throw new Error(`Unknown palette key "${ch}"`)
        ;(paths[color] ??= []).push(`M${x} ${y}h${run}v1h-${run}z`)
      }
      x += run
    }
  })
  const body = Object.entries(paths)
    .map(([color, d]) => `<path fill="${color}" d="${d.join('')}"/>`)
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${body}</svg>`
}

export function svgDataUri(svg: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export function gridToDataUri(rows: readonly string[], palette?: Record<string, string>): string {
  return svgDataUri(gridToSvg(rows, palette))
}
