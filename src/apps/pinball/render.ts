import type { Sim } from './sim'
import { archPoints, BALL_R, BUMPERS, FLIPPERS, GATE, LANES, RANKS, SAUCER, SLINGSHOTS, TARGETS, WALLS, type V } from './table'

/** Smooth, shaded "pre-rendered 3D" renderer (late-90s look). Table units → 480×720 canvas. */
export const SCALE = 15
export const CANVAS_W = 480
export const CANVAS_H = 720

type Ctx = CanvasRenderingContext2D
const px = (u: number) => u * SCALE

function path(ctx: Ctx, pts: readonly V[], close = false) {
  ctx.beginPath()
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(px(x), px(y)) : ctx.moveTo(px(x), px(y))))
  if (close) ctx.closePath()
}

/** Chrome rail: dark core, bright specular line, soft drop shadow. */
function rail(ctx: Ctx, pts: readonly V[], width = 7) {
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.shadowColor = 'rgba(0,0,0,0.55)'
  ctx.shadowBlur = 6
  ctx.shadowOffsetX = 3
  ctx.shadowOffsetY = 5
  path(ctx, pts)
  ctx.strokeStyle = '#5b6170'
  ctx.lineWidth = width
  ctx.stroke()
  ctx.shadowColor = 'transparent'
  path(ctx, pts)
  ctx.strokeStyle = '#b9c0cc'
  ctx.lineWidth = width - 3
  ctx.stroke()
  path(ctx, pts)
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.restore()
}

function glowText(ctx: Ctx, text: string, x: number, y: number, size: number, fill: string | CanvasGradient, glow: string) {
  ctx.save()
  ctx.font = `italic 900 ${size}px 'Arial Black', 'Franklin Gothic Heavy', Impact, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = glow
  ctx.shadowBlur = 16
  ctx.lineWidth = 5
  ctx.strokeStyle = 'rgba(0,0,20,0.85)'
  ctx.strokeText(text, x, y)
  ctx.fillStyle = fill
  ctx.fillText(text, x, y)
  ctx.restore()
}

/** A round insert lamp: dark glass when off, glowing when lit. */
function lamp(ctx: Ctx, x: number, y: number, r: number, color: string, on: boolean) {
  ctx.save()
  if (on) {
    ctx.shadowColor = color
    ctx.shadowBlur = 18
  }
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r)
  g.addColorStop(0, on ? '#ffffff' : 'rgba(255,255,255,0.25)')
  g.addColorStop(0.35, on ? color : 'rgba(60,60,80,0.9)')
  g.addColorStop(1, on ? color : 'rgba(15,15,30,0.95)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'
  ctx.lineWidth = 1
  ctx.stroke()
}

export function renderStatic(labels: readonly string[]): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = CANVAS_W
  c.height = CANVAS_H
  const ctx = c.getContext('2d')!

  // Cabinet wood around the playfield.
  const wood = ctx.createLinearGradient(0, 0, CANVAS_W, 0)
  wood.addColorStop(0, '#3b1f0e')
  wood.addColorStop(0.5, '#6b3a1c')
  wood.addColorStop(1, '#3b1f0e')
  ctx.fillStyle = wood
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = `rgba(0,0,0,${0.05 + (i % 3) * 0.03})`
    ctx.beginPath()
    ctx.moveTo(0, i * 19)
    ctx.bezierCurveTo(CANVAS_W * 0.3, i * 19 + 6, CANVAS_W * 0.7, i * 19 - 6, CANVAS_W, i * 19 + 3)
    ctx.stroke()
  }

  // Playfield: deep lacquered blue with a light falloff.
  const field: V[] = [[1, 48], ...archPoints(), [31, 48]]
  ctx.save()
  path(ctx, field, true)
  ctx.clip()
  const pf = ctx.createLinearGradient(0, 0, 0, CANVAS_H)
  pf.addColorStop(0, '#0d1b52')
  pf.addColorStop(0.45, '#13307a')
  pf.addColorStop(1, '#081236')
  ctx.fillStyle = pf
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
  const spot = ctx.createRadialGradient(px(14.7), px(22), 20, px(14.7), px(22), px(22))
  spot.addColorStop(0, 'rgba(120,170,255,0.28)')
  spot.addColorStop(1, 'rgba(120,170,255,0)')
  ctx.fillStyle = spot
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  // Circuit-board traces (playfield art).
  let seed = 97
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  ctx.lineWidth = 2
  for (let n = 0; n < 26; n++) {
    let x = 40 + rnd() * 380
    let y = 140 + rnd() * 470
    ctx.strokeStyle = 'rgba(80,160,255,0.16)'
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let s = 0; s < 4; s++) {
      const len = 20 + rnd() * 50
      if (rnd() < 0.5) x += len
      else {
        x += len * 0.7
        y += len * 0.7
      }
      ctx.lineTo(x, y)
    }
    ctx.stroke()
    ctx.fillStyle = 'rgba(120,190,255,0.3)'
    ctx.beginPath()
    ctx.arc(x, y, 3, 0, Math.PI * 2)
    ctx.fill()
  }

  // Plunger lane (darker) and centre artwork.
  ctx.fillStyle = 'rgba(0,0,0,0.35)'
  ctx.fillRect(px(28.4), px(12), px(2.6), px(36))
  const gold = ctx.createLinearGradient(0, px(23), 0, px(28))
  gold.addColorStop(0, '#fff6b0')
  gold.addColorStop(0.5, '#ffc21a')
  gold.addColorStop(1, '#c46a00')
  glowText(ctx, 'SHIP IT!', px(14.7), px(25.4), 56, gold, 'rgba(255,190,40,0.8)')
  ctx.font = "700 14px Tahoma, Verdana, sans-serif"
  ctx.textAlign = 'center'
  ctx.fillStyle = '#8fc4ff'
  ctx.fillText('P I N B A L L', px(14.7), px(28.6))
  // Arrow inserts pointing at the saucer.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = `rgba(255,210,60,${0.15 + i * 0.08})`
    ctx.beginPath()
    const ax = px(19.6 + i * 1.2)
    const ay = px(27.5 - i * 1.1)
    ctx.moveTo(ax, ay)
    ctx.lineTo(ax + 14, ay - 10)
    ctx.lineTo(ax + 4, ay + 2)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  // Slingshot plastics.
  for (const s of SLINGSHOTS) {
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.6)'
    ctx.shadowBlur = 8
    ctx.shadowOffsetY = 5
    path(ctx, s.points, true)
    const g = ctx.createLinearGradient(px(s.points[0][0]), px(s.points[0][1]), px(s.points[1][0]), px(s.points[2][1]))
    g.addColorStop(0, '#f5f7ff')
    g.addColorStop(1, '#9aa6c8')
    ctx.fillStyle = g
    ctx.fill()
    ctx.restore()
  }
  // Pockets behind the slings.
  for (const pts of [
    [[1, 29.8], [3.6, 30.6], [3.6, 36.4], [1, 34]],
    [[28.4, 29.8], [25.8, 30.6], [25.8, 36.4], [28.4, 34]],
  ] as V[][]) {
    path(ctx, pts, true)
    ctx.fillStyle = '#1a2240'
    ctx.fill()
  }

  // Rails and guides.
  rail(ctx, archPoints(), 9)
  for (const w of WALLS) rail(ctx, w)
  rail(ctx, [GATE[0], GATE[1]], 4)

  // Lane guide letters, target labels, saucer.
  ctx.textAlign = 'center'
  ctx.font = "900 15px 'Arial Black', Tahoma, sans-serif"
  ;['F', 'I', 'X'].forEach((ch, i) => {
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.fillText(ch, px(LANES[i][0]), px(9.3))
  })
  ctx.textAlign = 'left'
  ctx.font = "700 11px Tahoma, Verdana, sans-serif"
  TARGETS.forEach((t, i) => {
    ctx.fillStyle = '#9fc6ff'
    ctx.fillText((labels[i] ?? `PROJECT ${i + 1}`).slice(0, 12), px(2.4), px(t.c[1]) + 4)
  })
  const sc = ctx.createRadialGradient(px(SAUCER.c[0]), px(SAUCER.c[1]), 2, px(SAUCER.c[0]), px(SAUCER.c[1]), px(SAUCER.r) + 5)
  sc.addColorStop(0, '#000')
  sc.addColorStop(0.7, '#111')
  sc.addColorStop(1, '#9aa3b5')
  ctx.fillStyle = sc
  ctx.beginPath()
  ctx.arc(px(SAUCER.c[0]), px(SAUCER.c[1]), px(SAUCER.r) + 5, 0, Math.PI * 2)
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.fillStyle = '#9fc6ff'
  ctx.font = "700 11px Tahoma, Verdana, sans-serif"
  ctx.fillText('DEPLOY', px(SAUCER.c[0]), px(SAUCER.c[1]) + 30)
  ctx.fillStyle = 'rgba(160,190,255,0.5)'
  ctx.fillText('CAREER', px(14.7), px(34.7))
  return c
}

function bumper(ctx: Ctx, x: number, y: number, r: number, lit: boolean) {
  const h = 9 // cylinder height (px), drawn "up" the screen for a 3/4 view
  ctx.save()
  // contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)'
  ctx.beginPath()
  ctx.ellipse(x + 4, y + 6, r + 2, r * 0.9 + 2, 0, 0, Math.PI * 2)
  ctx.fill()
  // skirt (white plastic body)
  const body = ctx.createLinearGradient(x - r, 0, x + r, 0)
  body.addColorStop(0, '#9aa0b0')
  body.addColorStop(0.45, '#ffffff')
  body.addColorStop(1, '#7c8294')
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.ellipse(x, y, r, r * 0.88, 0, 0, Math.PI)
  ctx.lineTo(x - r, y - h)
  ctx.ellipse(x, y - h, r, r * 0.88, 0, Math.PI, 0, true)
  ctx.closePath()
  ctx.fill()
  // cap
  if (lit) {
    ctx.shadowColor = '#ffe066'
    ctx.shadowBlur = 24
  }
  const cap = ctx.createRadialGradient(x - r * 0.35, y - h - r * 0.4, 2, x, y - h, r)
  cap.addColorStop(0, lit ? '#ffffff' : '#ff9a9a')
  cap.addColorStop(0.45, lit ? '#ffe066' : '#e01b24')
  cap.addColorStop(1, lit ? '#ff9f1a' : '#7a0710')
  ctx.fillStyle = cap
  ctx.beginPath()
  ctx.ellipse(x, y - h, r * 0.92, r * 0.8, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = lit ? '#5a2a00' : '#ffe3e3'
  ctx.font = "900 11px 'Arial Black', Tahoma, sans-serif"
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('100', x, y - h + 1)
  ctx.restore()
}

function flipper(ctx: Ctx, sim: Sim, i: number) {
  const f = FLIPPERS[i]
  const pose = sim.flipperPose(i)
  const dir = f.side === 'left' ? 1 : -1
  const L = f.length * dir
  ctx.save()
  ctx.translate(px(pose.x), px(pose.y))
  ctx.rotate(pose.angle)
  const shape = () => {
    ctx.beginPath()
    ctx.moveTo(0, px(-0.62))
    ctx.lineTo(px(L), px(-0.3))
    ctx.arc(px(L), 0, px(0.3), -Math.PI / 2, Math.PI / 2, dir < 0)
    ctx.lineTo(0, px(0.62))
    ctx.arc(0, 0, px(0.62), Math.PI / 2, -Math.PI / 2, dir < 0)
    ctx.closePath()
  }
  ctx.shadowColor = 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = 8
  ctx.shadowOffsetX = 3
  ctx.shadowOffsetY = 6
  shape()
  ctx.fillStyle = '#c4161c'
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.save()
  ctx.scale(0.86, 0.6)
  shape()
  const g = ctx.createLinearGradient(0, px(-0.6), 0, px(0.6))
  g.addColorStop(0, '#ffffff')
  g.addColorStop(1, '#b9bfcc')
  ctx.fillStyle = g
  ctx.fill()
  ctx.restore()
  const pin = ctx.createRadialGradient(-2, -2, 1, 0, 0, 7)
  pin.addColorStop(0, '#ffffff')
  pin.addColorStop(1, '#707784')
  ctx.fillStyle = pin
  ctx.beginPath()
  ctx.arc(0, 0, 5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function ball(ctx: Ctx, x: number, y: number, r: number) {
  ctx.save()
  ctx.fillStyle = 'rgba(0,0,0,0.5)'
  ctx.beginPath()
  ctx.ellipse(x + 4, y + 6, r, r * 0.8, 0, 0, Math.PI * 2)
  ctx.fill()
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.25, '#e8ecf4')
  g.addColorStop(0.55, '#7d8597')
  g.addColorStop(0.8, '#3c4252')
  g.addColorStop(1, '#a8b4cc')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  // environment reflection band
  ctx.strokeStyle = 'rgba(160,200,255,0.55)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(x, y + r * 0.15, r * 0.7, Math.PI * 0.15, Math.PI * 0.85)
  ctx.stroke()
  ctx.restore()
}

export function renderFrame(ctx: Ctx, sim: Sim, background: HTMLCanvasElement, blink: boolean) {
  ctx.drawImage(background, 0, 0)

  LANES.forEach(([x], i) => lamp(ctx, px(x), px(6.3), 7, '#ffd23a', sim.lanes[i]))
  ctx.textAlign = 'center'
  ctx.font = "900 15px 'Arial Black', Tahoma, sans-serif"
  ;['F', 'I', 'X'].forEach((ch, i) => {
    if (!sim.lanes[i]) return
    ctx.fillStyle = '#ffffff'
    ctx.fillText(ch, px(LANES[i][0]), px(9.3))
  })

  // Stand-up targets with lit faces.
  TARGETS.forEach((t, i) => {
    const [cx, cy] = t.c
    const [hx, hy] = t.half
    const lit = sim.targets[i]
    ctx.save()
    if (lit) {
      ctx.shadowColor = '#3dff8a'
      ctx.shadowBlur = 14
    }
    path(ctx, [[cx - hx, cy - hy - 0.5], [cx + hx, cy - hy], [cx + hx, cy + hy], [cx - hx, cy + hy + 0.5]], true)
    const g = ctx.createLinearGradient(px(cx - hx), 0, px(cx + hx), 0)
    g.addColorStop(0, lit ? '#0a7a3a' : '#7a0a1c')
    g.addColorStop(1, lit ? '#7dffb0' : '#ff5a6e')
    ctx.fillStyle = g
    ctx.fill()
    ctx.restore()
  })

  if (sim.targets.every(Boolean)) lamp(ctx, px(SAUCER.c[0]), px(SAUCER.c[1]) - 26, 6, '#ffd23a', blink)

  SLINGSHOTS.forEach((s, i) => {
    const a = s.points[s.kickEdge]
    const b = s.points[(s.kickEdge + 1) % 3]
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineWidth = 6
    ctx.strokeStyle = sim.slingFlash[i] > 0 ? '#ffffff' : '#d01c22'
    if (sim.slingFlash[i] > 0) {
      ctx.shadowColor = '#ffffff'
      ctx.shadowBlur = 16
    }
    ctx.beginPath()
    ctx.moveTo(px(a[0]), px(a[1]))
    ctx.lineTo(px(b[0]), px(b[1]))
    ctx.stroke()
    ctx.restore()
  })

  // Career ladder lamps.
  RANKS.forEach((_, i) => lamp(ctx, px(10.2 + i * 2.25), px(32.6), 6, '#ffd23a', i <= sim.rank))
  // Ball save lamp.
  const saving = sim.ballSave > 0 && (sim.ballSave > 2 || blink)
  lamp(ctx, px(14.7), px(45.4), 7, '#3dff8a', saving)

  BUMPERS.forEach((b, i) => bumper(ctx, px(b.c[0]), px(b.c[1]), px(b.r), sim.bumperFlash[i] > 0))
  FLIPPERS.forEach((_, i) => flipper(ctx, sim, i))
  for (const b of sim.balls) {
    const p = b.body.getPosition()
    ball(ctx, px(p.x), px(p.y), px(BALL_R))
  }

  // Plunger: chrome rod with a red knob, pulled back by the charge.
  const pull = sim.plungerCharge * 22
  const rod = ctx.createLinearGradient(px(29.1), 0, px(30.4), 0)
  rod.addColorStop(0, '#6b7280')
  rod.addColorStop(0.5, '#f1f3f7')
  rod.addColorStop(1, '#6b7280')
  ctx.fillStyle = rod
  ctx.fillRect(px(29.2), px(47.6) + pull, px(1), CANVAS_H)
  ctx.fillStyle = '#c4161c'
  ctx.fillRect(px(28.8), px(47.6) + pull - 6, px(1.8), 6)

  if (sim.tilted && blink) glowText(ctx, 'TILT', px(14.7), px(38), 64, '#ff3030', 'rgba(255,40,40,0.9)')
  if (sim.state === 'attract' || sim.state === 'over') {
    ctx.fillStyle = 'rgba(0,0,20,0.55)'
    ctx.fillRect(0, px(19.5), CANVAS_W, 110)
    glowText(ctx, sim.state === 'over' ? 'GAME OVER' : 'SHIP IT!', CANVAS_W / 2, px(19.5) + 42, 44, '#ffd23a', 'rgba(255,200,40,0.8)')
    if (blink) {
      ctx.fillStyle = '#ffffff'
      ctx.font = "700 16px Tahoma, Verdana, sans-serif"
      ctx.textAlign = 'center'
      ctx.fillText('Press Space to play', CANVAS_W / 2, px(19.5) + 88)
    }
  }
}
