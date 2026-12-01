/**
 * Tiny procedural pixel painter. Icons are described in a 32-unit space and rasterised at any size
 * (32 or 16), always with 1px outlines and 1px bevel highlights so both sizes stay crisp.
 */
export type Mask = (x: number, y: number) => boolean
export interface ShapeStyle {
  readonly fill?: string
  readonly outline?: string
  readonly hi?: string
  readonly sh?: string
}

export class Painter {
  readonly size: number
  readonly k: number
  private readonly grid: string[][]

  constructor(size: number) {
    this.size = size
    this.k = size / 32
    this.grid = Array.from({ length: size }, () => Array<string>(size).fill('.'))
  }

  /** Unit → pixel coordinate. */
  u(v: number): number {
    return Math.round(v * this.k)
  }

  set(x: number, y: number, c: string): void {
    if (x >= 0 && y >= 0 && x < this.size && y < this.size) this.grid[y][x] = c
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
        let c = style.fill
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

  rect(x: number, y: number, w: number, h: number, style: ShapeStyle | string): void {
    const x0 = this.u(x)
    const y0 = this.u(y)
    const x1 = Math.max(x0 + 1, this.u(x + w))
    const y1 = Math.max(y0 + 1, this.u(y + h))
    this.shape((px, py) => px >= x0 && px < x1 && py >= y0 && py < y1, typeof style === 'string' ? { fill: style } : style)
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, style: ShapeStyle | string): void {
    const { k } = this
    this.shape((px, py) => {
      const dx = (px + 0.5) / k - cx
      const dy = (py + 0.5) / k - cy
      return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1
    }, typeof style === 'string' ? { fill: style } : style)
  }

  circle(cx: number, cy: number, r: number, style: ShapeStyle | string): void {
    this.ellipse(cx, cy, r, r, style)
  }

  poly(points: ReadonlyArray<readonly [number, number]>, style: ShapeStyle | string): void {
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
    }, typeof style === 'string' ? { fill: style } : style)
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
}
