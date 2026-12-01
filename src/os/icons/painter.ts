/**
 * Tiny procedural pixel painter. Icons are described in a 32-unit space and rasterised at any size
 * (32 or 16), always with 1px outlines and 1px bevel highlights so both sizes stay crisp.
 */
import { gridToDataUri, PALETTE } from './pixel'

export type Mask = (x: number, y: number) => boolean
/** A colour: a palette key ('k', 'w', …), a '#rrggbb' hex, or a per-pixel function (gradients). */
export type Paint = string | ((x: number, y: number) => string)
export interface ShapeStyle {
  readonly fill?: Paint
  readonly outline?: string
  readonly hi?: string
  readonly sh?: string
}

const hexToRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const asStyle = (style: ShapeStyle | Paint): ShapeStyle =>
  typeof style === 'string' || typeof style === 'function' ? { fill: style } : style
const resolve = (c: string) => (c.startsWith('#') ? c : PALETTE[c] ?? c)

/** Blend two colours (palette keys or hex) and quantise so icons stay small. */
export function mix(a: string, b: string, t: number): string {
  const ca = hexToRgb(resolve(a))
  const cb = hexToRgb(resolve(b))
  const q = Math.round(Math.max(0, Math.min(1, t)) * 8) / 8
  return `#${ca.map((v, i) => Math.round(v + (cb[i] - v) * q).toString(16).padStart(2, '0')).join('')}`
}

export class Painter {
  readonly size: number
  readonly k: number
  private readonly grid: string[][]
  /** Hex colours mapped to private-use characters so the grid stays one char per pixel. */
  private readonly extra = new Map<string, string>()

  constructor(size: number) {
    this.size = size
    this.k = size / 32
    this.grid = Array.from({ length: size }, () => Array<string>(size).fill('.'))
  }

  /** Unit → pixel coordinate. */
  u(v: number): number {
    return Math.round(v * this.k)
  }

  private key(c: string): string {
    if (!c.startsWith('#')) return c
    let k = this.extra.get(c)
    if (!k) {
      k = String.fromCharCode(0xe000 + this.extra.size)
      this.extra.set(c, k)
    }
    return k
  }

  set(x: number, y: number, c: string): void {
    if (x >= 0 && y >= 0 && x < this.size && y < this.size) this.grid[y][x] = this.key(c)
  }

  // ─── Gradient helpers (unit-space coordinates) ───
  vgrad(y0: number, y1: number, c0: string, c1: string): Paint {
    return (_x, y) => mix(c0, c1, ((y + 0.5) / this.k - y0) / (y1 - y0))
  }
  hgrad(x0: number, x1: number, c0: string, c1: string): Paint {
    return (x) => mix(c0, c1, ((x + 0.5) / this.k - x0) / (x1 - x0))
  }
  dgrad(c0: string, c1: string): Paint {
    return (x, y) => mix(c0, c1, (x + y + 1) / (2 * this.size))
  }
  radial(cx: number, cy: number, r: number, c0: string, c1: string): Paint {
    return (x, y) => mix(c0, c1, Math.hypot((x + 0.5) / this.k - cx, (y + 0.5) / this.k - cy) / r)
  }

  /** Set a pixel addressed in unit space. */
  dot(ux: number, uy: number, c: string): void {
    this.set(Math.min(this.size - 1, Math.floor(ux * this.k)), Math.min(this.size - 1, Math.floor(uy * this.k)), c)
  }

  /** Paint a mask defined in pixel space. */
  shape(mask: Mask, style: ShapeStyle): void {
    const { size } = this
    const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < size && y < size && mask(x, y)
    const edge = (x: number, y: number) =>
      !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!inside(x, y)) continue
        let c = typeof style.fill === 'function' ? style.fill(x, y) : style.fill
        if (style.outline && edge(x, y)) c = style.outline
        else if (style.outline && (style.hi || style.sh)) {
          // second ring: light on the top/left, dark on the bottom/right
          if (style.sh && (edge(x + 1, y) || edge(x, y + 1))) c = style.sh
          if (style.hi && (edge(x - 1, y) || edge(x, y - 1))) c = style.hi
        } else if (!style.outline && (style.hi || style.sh)) {
          if (style.hi && (!inside(x - 1, y) || !inside(x, y - 1))) c = style.hi
          if (style.sh && (!inside(x + 1, y) || !inside(x, y + 1))) c = style.sh
        }
        if (c) this.set(x, y, c)
      }
    }
  }

  rect(x: number, y: number, w: number, h: number, style: ShapeStyle | Paint): void {
    const x0 = this.u(x)
    const y0 = this.u(y)
    const x1 = Math.max(x0 + 1, this.u(x + w))
    const y1 = Math.max(y0 + 1, this.u(y + h))
    this.shape((px, py) => px >= x0 && px < x1 && py >= y0 && py < y1, asStyle(style))
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, style: ShapeStyle | Paint): void {
    const { k } = this
    this.shape((px, py) => {
      const dx = (px + 0.5) / k - cx
      const dy = (py + 0.5) / k - cy
      return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1
    }, asStyle(style))
  }

  circle(cx: number, cy: number, r: number, style: ShapeStyle | Paint): void {
    this.ellipse(cx, cy, r, r, style)
  }

  poly(points: ReadonlyArray<readonly [number, number]>, style: ShapeStyle | Paint): void {
    const { k } = this
    this.shape((px, py) => {
      const x = (px + 0.5) / k
      const y = (py + 0.5) / k
      let inside = false
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i]
        const [xj, yj] = points[j]
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
      }
      return inside
    }, asStyle(style))
  }

  /** 1px line in unit space (Bresenham on the rasterised endpoints). */
  line(x0: number, y0: number, x1: number, y1: number, c: string): void {
    let ax = Math.min(this.size - 1, Math.floor(x0 * this.k))
    let ay = Math.min(this.size - 1, Math.floor(y0 * this.k))
    const bx = Math.min(this.size - 1, Math.floor(x1 * this.k))
    const by = Math.min(this.size - 1, Math.floor(y1 * this.k))
    const dx = Math.abs(bx - ax)
    const dy = -Math.abs(by - ay)
    const sx = ax < bx ? 1 : -1
    const sy = ay < by ? 1 : -1
    let err = dx + dy
    for (;;) {
      this.set(ax, ay, c)
      if (ax === bx && ay === by) break
      const e2 = 2 * err
      if (e2 >= dy) {
        err += dy
        ax += sx
      }
      if (e2 <= dx) {
        err += dx
        ay += sy
      }
    }
  }

  /** Stamp a literal pixel grid at a unit offset (1 char = 1 target pixel). */
  stamp(ux: number, uy: number, rows: readonly string[]): void {
    const ox = this.u(ux)
    const oy = this.u(uy)
    rows.forEach((row, dy) => {
      for (let dx = 0; dx < row.length; dx++) if (row[dx] !== '.') this.set(ox + dx, oy + dy, row[dx])
    })
  }

  rows(): string[] {
    return this.grid.map((row) => row.join(''))
  }

  toDataUri(): string {
    const palette = { ...PALETTE }
    for (const [hex, k] of this.extra) palette[k] = hex
    return gridToDataUri(this.rows(), palette)
  }
}
