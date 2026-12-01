import { drawText, drawTextCentered } from './font'
import type { Sim } from './sim'
import { archPoints, BALL_R, BUMPERS, FLIPPERS, GATE, LANES, RANKS, SAUCER, SLINGSHOTS, TARGETS, WALLS, type V } from './table'

/** Pixel-art renderer: table units → a 200×300 canvas, drawn with hard-edged spans (no anti-aliasing). */
export const SCALE = 6.25
export const CANVAS_W = 200
export const CANVAS_H = 300

const px = (u: number) => u * SCALE

type Ctx = CanvasRenderingContext2D

function fillCircle(ctx: Ctx, cx: number, cy: number, r: number, color: string) {
  ctx.fillStyle = color
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    const dy = y + 0.5 - cy
    if (Math.abs(dy) > r) continue
    const half = Math.sqrt(r * r - dy * dy)
    const x0 = Math.round(cx - half)
    const x1 = Math.round(cx + half)
    if (x1 > x0) ctx.fillRect(x0, y, x1 - x0, 1)
  }
}

function fillPoly(ctx: Ctx, pts: ReadonlyArray<readonly [number, number]>, color: string) {
  ctx.fillStyle = color
  const ys = pts.map((p) => p[1])
  const y0 = Math.floor(Math.min(...ys))
  const y1 = Math.ceil(Math.max(...ys))
  for (let y = y0; y <= y1; y++) {
    const sy = y + 0.5
    const xs: number[] = []
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i]
      const [xj, yj] = pts[j]
      if (yi > sy !== yj > sy) xs.push(xi + ((sy - yi) * (xj - xi)) / (yj - yi))
    }
    xs.sort((a, b) => a - b)
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const a = Math.round(xs[k])
      const b = Math.round(xs[k + 1])
      if (b > a) ctx.fillRect(a, y, b - a, 1)
    }
  }
}

function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, w = 1) {
  ctx.fillStyle = color
  let ax = Math.round(x0)
  let ay = Math.round(y0)
  const bx = Math.round(x1)
  const by = Math.round(y1)
  const dx = Math.abs(bx - ax)
  const dy = -Math.abs(by - ay)
  const sx = ax < bx ? 1 : -1
  const sy = ay < by ? 1 : -1
  let err = dx + dy
  const o = Math.floor(w / 2)
  for (;;) {
    ctx.fillRect(ax - o, ay - o, w, w)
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

function polyline(ctx: Ctx, pts: readonly V[], color: string, w: number) {
  for (let i = 0; i + 1 < pts.length; i++) line(ctx, px(pts[i][0]), px(pts[i][1]), px(pts[i + 1][0]), px(pts[i + 1][1]), color, w)
}

/** Seeded decorative "circuit board" traces for the playfield art. */
function circuit(ctx: Ctx) {
  let seed = 98
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let n = 0; n < 34; n++) {
    let x = Math.round(rnd() * 170) + 8
    let y = Math.round(rnd() * 230) + 50
    ctx.fillStyle = '#0a3a6a'
    for (let s = 0; s < 6; s++) {
      const len = 4 + Math.round(rnd() * 14)
      const dir = Math.floor(rnd() * 3)
      for (let k = 0; k < len; k++) {
        if (dir === 0) x++
        else if (dir === 1) y++
        else {
          x++
          y++
        }
        ctx.fillRect(x, y, 1, 1)
      }
    }
    ctx.fillStyle = '#1a5a8a'
    ctx.fillRect(x - 1, y - 1, 3, 3)
  }
}

export function renderStatic(labels: readonly string[]): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = CANVAS_W
  c.height = CANVAS_H
  const ctx = c.getContext('2d')!

  // Cabinet surround, playfield inside the arch.
  ctx.fillStyle = '#202020'
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
  const arch = archPoints().map(([x, y]) => [px(x), px(y)] as [number, number])
  const field: [number, number][] = [[px(1), px(48)], ...arch.map((p) => p), [px(31), px(48)]]
  fillPoly(ctx, field, '#00205a')
  // Vertical gradient by bands (dithered look).
  for (let y = 0; y < CANVAS_H; y += 2) {
    const t = y / CANVAS_H
    ctx.fillStyle = `rgba(0, ${Math.round(40 + 60 * t)}, ${Math.round(120 + 60 * t)}, 0.18)`
    ctx.fillRect(px(1), y, px(30), 1)
  }
  circuit(ctx)
  // Plunger lane.
  fillPoly(ctx, [[px(28.4), px(13)], [px(31), px(11)], [px(31), px(47.6)], [px(28.4), px(47.6)]], '#101830')

  // Centre art: logo and rank ladder inserts.
  drawTextCentered(ctx, 'SHIP IT!', px(14.7) + 1, px(25.5) + 1, '#000000', 3)
  drawTextCentered(ctx, 'SHIP IT!', px(14.7), px(25.5), '#ffd200', 3)
  drawTextCentered(ctx, 'PINBALL', px(14.7), px(25.5) + 18, '#6fc3ff', 1)

  // Slingshots and their back-fill.
  for (const s of SLINGSHOTS) {
    fillPoly(ctx, s.points.map(([x, y]) => [px(x), px(y)]), '#c0c0c0')
  }
  fillPoly(ctx, [[px(1), px(29.8)], [px(3.6), px(30.6)], [px(3.6), px(36.4)], [px(1), px(34)]], '#404858')
  fillPoly(ctx, [[px(28.4), px(29.8)], [px(25.8), px(30.6)], [px(25.8), px(36.4)], [px(28.4), px(34)]], '#404858')

  // Rails.
  polyline(ctx, archPoints(), '#808080', 3)
  polyline(ctx, archPoints(), '#dfdfdf', 1)
  for (const w of WALLS) {
    polyline(ctx, w, '#808080', 3)
    polyline(ctx, w, '#dfdfdf', 1)
  }

  // One-way gate.
  line(ctx, px(GATE[0][0]), px(GATE[0][1]), px(GATE[1][0]), px(GATE[1][1]), '#ffd200', 1)

  // Lane letters.
  ;['F', 'I', 'X'].forEach((ch, i) => drawTextCentered(ctx, ch, px(LANES[i][0]) + 1, px(8.6), '#404860'))
  // Target labels (project names).
  TARGETS.forEach((t, i) => drawText(ctx, (labels[i] ?? `PRJ${i + 1}`).slice(0, 7), px(2.4), px(t.c[1]) - 2, '#6fa8d8'))
  // Saucer.
  fillCircle(ctx, px(SAUCER.c[0]), px(SAUCER.c[1]), px(SAUCER.r) + 1, '#808080')
  fillCircle(ctx, px(SAUCER.c[0]), px(SAUCER.c[1]), px(SAUCER.r), '#000000')
  drawTextCentered(ctx, 'DEPLOY', px(SAUCER.c[0]), px(SAUCER.c[1]) + 8, '#6fa8d8')
  // Rank ladder labels.
  RANKS.forEach((_, i) => fillCircle(ctx, px(10.2 + i * 2.25), px(32.4), 3, '#202838'))
  drawTextCentered(ctx, 'RANK', px(14.7), px(34.2), '#405070')
  // Drain hint.
  drawTextCentered(ctx, 'SAVE', px(14.7), px(45.6), '#202838')
  return c
}

export function renderFrame(ctx: Ctx, sim: Sim, background: HTMLCanvasElement, blink: boolean) {
  ctx.drawImage(background, 0, 0)

  // Lane lights.
  LANES.forEach(([x], i) => {
    const on = sim.lanes[i]
    fillCircle(ctx, px(x), px(6.2), 3, on ? '#ffd200' : '#3a3010')
    drawTextCentered(ctx, ['F', 'I', 'X'][i], px(x) + 1, px(8.6), on ? '#ffffff' : '#404860')
  })

  // Targets.
  TARGETS.forEach((t, i) => {
    const [cx, cy] = t.c
    const [hx, hy] = t.half
    const pts: [number, number][] = [
      [px(cx - hx), px(cy - hy - 0.5)],
      [px(cx + hx), px(cy - hy)],
      [px(cx + hx), px(cy + hy)],
      [px(cx - hx), px(cy + hy + 0.5)],
    ]
    fillPoly(ctx, pts, sim.targets[i] ? '#00ff60' : '#c00030')
    line(ctx, px(cx + hx), px(cy - hy), px(cx + hx), px(cy + hy), sim.targets[i] ? '#c0ffd0' : '#ff6080')
  })

  // Saucer arrow lights up when all project targets are lit.
  if (sim.targets.every(Boolean) && blink) drawTextCentered(ctx, '>> SHIP <<', px(SAUCER.c[0]) - 4, px(SAUCER.c[1]) - 12, '#ffd200')

  // Slingshot flashes (rubber on the kicking edge).
  SLINGSHOTS.forEach((s, i) => {
    const a = s.points[s.kickEdge]
    const b = s.points[(s.kickEdge + 1) % 3]
    line(ctx, px(a[0]), px(a[1]), px(b[0]), px(b[1]), sim.slingFlash[i] > 0 ? '#ffffff' : '#d02020', 2)
  })

  // Pop bumpers with a raised (2.5D) cap.
  BUMPERS.forEach((b, i) => {
    const x = px(b.c[0])
    const y = px(b.c[1])
    const r = px(b.r)
    const lit = sim.bumperFlash[i] > 0
    fillCircle(ctx, x + 1, y + 2, r, '#000018')
    fillCircle(ctx, x, y, r, '#dfdfdf')
    fillCircle(ctx, x, y - 1, r - 2, lit ? '#ffff80' : '#d00000')
    fillCircle(ctx, x - 2, y - 3, 2, lit ? '#ffffff' : '#ff6060')
    drawTextCentered(ctx, ['100', '100', '100'][i], x, y - 3, lit ? '#000000' : '#ffd0d0')
  })

  // Rank ladder.
  RANKS.forEach((_, i) => fillCircle(ctx, px(10.2 + i * 2.25), px(32.4), 2, i <= sim.rank ? '#ffd200' : '#303848'))
  // Ball save light.
  if (sim.ballSave > 0 && (sim.ballSave > 2 || blink)) drawTextCentered(ctx, 'SAVE', px(14.7), px(45.6), '#00ff60')

  // Flippers.
  FLIPPERS.forEach((f, i) => {
    const pose = sim.flipperPose(i)
    const dir = f.side === 'left' ? 1 : -1
    const cos = Math.cos(pose.angle)
    const sin = Math.sin(pose.angle)
    const tf = (lx: number, ly: number): [number, number] => [px(pose.x + lx * cos - ly * sin), px(pose.y + lx * sin + ly * cos)]
    const L = f.length * dir
    const poly = [tf(0, -0.62), tf(L, -0.3), tf(L, 0.3), tf(0, 0.62)]
    const [tx, ty] = tf(L, 0)
    // Shadow, rubber outline, white body.
    fillPoly(ctx, poly.map(([x, y]) => [x + 1, y + 2] as [number, number]), '#000018')
    fillPoly(ctx, poly, '#c00000')
    fillCircle(ctx, px(pose.x), px(pose.y), px(0.62), '#c00000')
    fillCircle(ctx, tx, ty, px(0.3), '#c00000')
    const inner = [tf(0.2 * dir, -0.36), tf(L - 0.2 * dir, -0.12), tf(L - 0.2 * dir, 0.12), tf(0.2 * dir, 0.36)]
    fillPoly(ctx, inner, '#ffffff')
    fillCircle(ctx, px(pose.x), px(pose.y), 2, '#808080')
  })

  // Balls (with a drop shadow for depth).
  for (const ball of sim.balls) {
    const p = ball.body.getPosition()
    const x = px(p.x)
    const y = px(p.y)
    const r = px(BALL_R)
    fillCircle(ctx, x + 1.5, y + 2, r, 'rgba(0,0,0,0.55)')
    fillCircle(ctx, x, y, r, '#a0a0a8')
    fillCircle(ctx, x - 0.5, y - 0.5, r - 1, '#d8d8e0')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(Math.round(x - 2), Math.round(y - 2), 2, 1)
  }

  // Plunger tip compresses with charge.
  const tip = px(47.6) + Math.round(sim.plungerCharge * 4)
  ctx.fillStyle = '#c0c0c0'
  ctx.fillRect(px(28.9), tip - 2, px(1.6), 2)
  ctx.fillStyle = '#808080'
  ctx.fillRect(px(29.5), tip, 3, CANVAS_H - tip)

  if (sim.tilted && blink) drawTextCentered(ctx, 'TILT', px(14.7), px(38), '#ff2020', 3)
  if (sim.state === 'attract' || sim.state === 'over') {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.fillRect(0, px(20), CANVAS_W, 44)
    drawTextCentered(ctx, sim.state === 'over' ? 'GAME OVER' : 'SHIP IT! PINBALL', CANVAS_W / 2, px(20) + 8, '#ffd200', 2)
    if (blink) drawTextCentered(ctx, 'PRESS SPACE TO PLAY', CANVAS_W / 2, px(20) + 28, '#ffffff')
  }
}
