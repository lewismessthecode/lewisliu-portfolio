import { useEffect, useRef, useState } from 'react'
import type { DesktopCue } from '../../lib/desktop-sound'
import { loadBest, saveBest } from './score'

// ─── Hex Grid Helpers (Axial Coordinates, 6 directions) ───
const HEX_DIRS = [
  { dq: 0, dr: -1 }, // 0: North
  { dq: 1, dr: -1 }, // 1: NE
  { dq: 1, dr: 0 },  // 2: SE
  { dq: 0, dr: 1 },  // 3: South
  { dq: -1, dr: 1 }, // 4: SW
  { dq: -1, dr: 0 }, // 5: NW
] as const

const ARENA_RADIUS = 8
const SQRT3 = Math.sqrt(3)

type HexCoord = { readonly q: number; readonly r: number }

function hexDist(q: number, r: number): number {
  return (Math.abs(q) + Math.abs(q + r) + Math.abs(r)) / 2
}

function hexKey(q: number, r: number): string {
  return `${q},${r}`
}

function axialToWorld(q: number, r: number): { x: number; z: number } {
  // Flat-top hex layout
  return {
    x: 1.5 * q,
    z: SQRT3 * (r + q * 0.5),
  }
}

type TileKind = 'green' | 'lime' | 'red' | 'blue' | 'hole'

function buildHexMap(): Map<string, { q: number; r: number; kind: TileKind }> {
  const map = new Map<string, { q: number; r: number; kind: TileKind }>()
  for (let q = -ARENA_RADIUS; q <= ARENA_RADIUS; q++) {
    for (let r = -ARENA_RADIUS; r <= ARENA_RADIUS; r++) {
      if (hexDist(q, r) > ARENA_RADIUS) continue
      let kind: TileKind = 'green'
      // Stylized colored hex bands & dark-blue edge features matching reference screenshot
      if (q === 0 && r === 0) kind = 'green'
      else if (Math.abs(q - r) <= 1 && Math.abs(q) >= 3) kind = 'red'
      else if (Math.abs(q + 2 * r) % 7 === 0 && hexDist(q, r) >= 2) kind = 'red'
      else if ((q * q + r * r) % 5 === 0) kind = 'lime'
      else if (hexDist(q, r) === ARENA_RADIUS && (q + r) % 3 === 0) kind = 'blue'
      else if (hexDist(q, r) === 5 && ((q === 3 && r === 2) || (q === -4 && r === 1))) kind = 'hole'
      map.set(hexKey(q, r), { q, r, kind })
    }
  }
  return map
}

const HEX_MAP = buildHexMap()
const WALKABLE_TILES = Array.from(HEX_MAP.values()).filter((t) => t.kind !== 'hole')

function pickHexFood(body: readonly HexCoord[]): HexCoord {
  const occupied = new Set(body.map((b) => hexKey(b.q, b.r)))
  const candidates = WALKABLE_TILES.filter((t) => !occupied.has(hexKey(t.q, t.r)))
  const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? WALKABLE_TILES[0]
  return { q: chosen.q, r: chosen.r }
}

type Phase = 'ready' | 'running' | 'paused' | 'lost' | 'won'

type HexGame = {
  body: HexCoord[]
  dirIndex: number
  food: HexCoord
  score: number
  eaten: number
  multiplier: number
  comboTimer: number // 0..1
  elapsedSec: number
  phase: Phase
}

function createInitialHexGame(): HexGame {
  const body: HexCoord[] = [
    { q: 0, r: 1 },
    { q: 0, r: 2 },
    { q: 0, r: 3 },
    { q: 0, r: 4 },
  ]
  return {
    body,
    dirIndex: 0,
    food: { q: 0, r: -2 },
    score: 0,
    eaten: 0,
    multiplier: 1,
    comboTimer: 0,
    elapsedSec: 0,
    phase: 'ready',
  }
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

// ─── Classic 2D Fallback Constants ───
const COLUMNS = 18
const ROWS = 14
const SIZE = COLUMNS * ROWS
const directions2D = {
  ArrowUp: { x: 0, y: -1, name: 'Up', symbol: '↑' },
  ArrowRight: { x: 1, y: 0, name: 'Right', symbol: '→' },
  ArrowDown: { x: 0, y: 1, name: 'Down', symbol: '↓' },
  ArrowLeft: { x: -1, y: 0, name: 'Left', symbol: '←' },
}
type Direction2D = keyof typeof directions2D
const directionKeys2D: readonly Direction2D[] = ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']

export default function Snake({
  active,
  sound,
}: {
  readonly active: boolean
  readonly sound: (cue: DesktopCue) => void
}) {
  const [mode, setMode] = useState<'3d' | '2d'>('3d')
  const [best, setBest] = useState(loadBest)
  const [hud, setHud] = useState({
    score: 0,
    eaten: 0,
    multiplier: 1,
    comboTimer: 0,
    elapsedSec: 0,
    phase: 'ready' as Phase,
  })

  // 3D state refs for smooth 60fps animation
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const game3DRef = useRef<HexGame>(createInitialHexGame())
  const turnQueueRef = useRef<Array<-1 | 1>>([])
  const boostRef = useRef(false)
  const camRef = useRef({ x: 0, z: 1.7, angle: -Math.PI / 2, stepFrac: 0 })
  const lastFrameRef = useRef<number>(0)
  const stepAccumRef = useRef(0)
  const activeRef = useRef(active)
  const bestRef = useRef(best)

  activeRef.current = active
  bestRef.current = best

  // 2D classic state
  const [game2D, setGame2D] = useState(() => ({
    body: [132, 131, 130] as readonly number[],
    food: 136 as number | undefined,
    direction: 'ArrowRight' as Direction2D,
    score: 0,
    phase: 'ready' as Phase,
  }))
  const next2DRef = useRef<Direction2D | null>(null)
  const board2DRef = useRef<HTMLDivElement>(null)

  function syncHud(g: HexGame) {
    setHud({
      score: g.score,
      eaten: g.eaten,
      multiplier: g.multiplier,
      comboTimer: g.comboTimer,
      elapsedSec: g.elapsedSec,
      phase: g.phase,
    })
  }

  function startOrToggle3D() {
    const g = game3DRef.current
    if (g.phase === 'running') {
      g.phase = 'paused'
      syncHud(g)
      return
    }
    if (g.phase === 'lost' || g.phase === 'won') {
      const fresh = createInitialHexGame()
      fresh.phase = 'running'
      game3DRef.current = fresh
      turnQueueRef.current = []
      const w = axialToWorld(fresh.body[0].q, fresh.body[0].r)
      camRef.current = { x: w.x, z: w.z, angle: -Math.PI / 2, stepFrac: 0 }
      stepAccumRef.current = 0
      syncHud(fresh)
    } else {
      g.phase = 'running'
      syncHud(g)
    }
    canvasRef.current?.focus()
  }

  function queueTurn(delta: -1 | 1) {
    if (game3DRef.current.phase !== 'running') return
    if (turnQueueRef.current.length < 2) {
      turnQueueRef.current.push(delta)
    }
  }

  // Auto-pause when window loses focus
  useEffect(() => {
    if (!active && game3DRef.current.phase === 'running') {
      game3DRef.current.phase = 'paused'
      syncHud(game3DRef.current)
    }
    if (!active && game2D.phase === 'running') {
      setGame2D((g) => ({ ...g, phase: 'paused' }))
    }
  }, [active, game2D.phase])

  // 3D Render + Step Loop
  useEffect(() => {
    if (mode !== '3d') return
    let rafId = 0

    function drawFrame(now: number) {
      const dt = lastFrameRef.current ? Math.min(0.05, (now - lastFrameRef.current) / 1000) : 0.016
      lastFrameRef.current = now

      const g = game3DRef.current
      const stepDuration = boostRef.current ? 0.14 : Math.max(0.18, 0.34 - g.eaten * 0.006)

      if (activeRef.current && g.phase === 'running') {
        g.elapsedSec += dt
        if (g.comboTimer > 0) {
          g.comboTimer = Math.max(0, g.comboTimer - dt / 8)
          if (g.comboTimer === 0) g.multiplier = 1
        }
        stepAccumRef.current += dt
        while (stepAccumRef.current >= stepDuration && g.phase === 'running') {
          stepAccumRef.current -= stepDuration
          const turn = turnQueueRef.current.shift() ?? 0
          g.dirIndex = (g.dirIndex + turn + 6) % 6
          const head = g.body[0]
          const step = HEX_DIRS[g.dirIndex]
          const nq = head.q + step.dq
          const nr = head.r + step.dr
          const tile = HEX_MAP.get(hexKey(nq, nr))

          const eats = nq === g.food.q && nr === g.food.r
          const keptBody = eats ? g.body : g.body.slice(0, -1)
          const hitSelf = keptBody.some((b) => b.q === nq && b.r === nr)

          if (!tile || tile.kind === 'hole' || hitSelf) {
            g.phase = 'lost'
            sound('lose')
            break
          }

          g.body = [{ q: nq, r: nr }, ...keptBody]
          if (eats) {
            g.eaten += 1
            g.multiplier = g.comboTimer > 0 ? Math.min(5, g.multiplier + 1) : 2
            g.comboTimer = 1
            g.score += 10 * g.multiplier
            sound('score')
            if (g.score > bestRef.current) {
              saveBest(g.score)
              setBest(g.score)
            }
            if (g.body.length >= WALKABLE_TILES.length) {
              g.phase = 'won'
            } else {
              g.food = pickHexFood(g.body)
            }
          }
        }
        syncHud(g)
      }

      // Smoothly interpolate camera behind snake head
      const headWorld = axialToWorld(g.body[0].q, g.body[0].r)
      const prevWorld = g.body[1] ? axialToWorld(g.body[1].q, g.body[1].r) : headWorld
      const dirVec = axialToWorld(HEX_DIRS[g.dirIndex].dq, HEX_DIRS[g.dirIndex].dr)
      const targetAngle = Math.atan2(dirVec.z, dirVec.x)

      // Interpolate head visual position during step
      const frac = g.phase === 'running' ? Math.min(1, stepAccumRef.current / stepDuration) : 1
      const visHeadX = prevWorld.x + (headWorld.x - prevWorld.x) * frac
      const visHeadZ = prevWorld.z + (headWorld.z - prevWorld.z) * frac

      camRef.current.x += (visHeadX - camRef.current.x) * Math.min(1, dt * 10)
      camRef.current.z += (visHeadZ - camRef.current.z) * Math.min(1, dt * 10)
      let angleDiff = targetAngle - camRef.current.angle
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2
      camRef.current.angle += angleDiff * Math.min(1, dt * 9)

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) renderNokia3D(ctx, canvas.width, canvas.height, g, camRef.current, visHeadX, visHeadZ, now)
      }

      rafId = window.requestAnimationFrame(drawFrame)
    }

    rafId = window.requestAnimationFrame(drawFrame)
    return () => window.cancelAnimationFrame(rafId)
  }, [mode, sound])

  // 2D Classic Game Loop
  useEffect(() => {
    if (mode !== '2d' || !active || game2D.phase !== 'running') return
    const timer = window.setInterval(() => {
      setGame2D((previous) => {
        const dir = next2DRef.current ?? previous.direction
        next2DRef.current = null
        const head = previous.body[0]
        const step = directions2D[dir]
        const x = (head % COLUMNS) + step.x
        const y = Math.floor(head / COLUMNS) + step.y
        const cell = y * COLUMNS + x
        const eats = cell === previous.food
        const body = eats ? previous.body : previous.body.slice(0, -1)
        if (x < 0 || y < 0 || x >= COLUMNS || y >= ROWS || body.includes(cell)) {
          sound('lose')
          return { ...previous, phase: 'lost' }
        }
        if (!eats) return { ...previous, body: [cell, ...body], direction: dir }
        const grown = [cell, ...body]
        const open = Array.from({ length: SIZE }, (_, idx) => idx).filter((idx) => !grown.includes(idx))
        const food = open.length ? open[Math.floor(Math.random() * open.length)] : undefined
        const score = previous.score + 10
        sound('score')
        if (score > bestRef.current) {
          saveBest(score)
          setBest(score)
        }
        return { body: grown, food, direction: dir, score, phase: food === undefined ? 'won' : 'running' }
      })
    }, Math.max(68, 165 - game2D.score * 1.4))
    return () => window.clearInterval(timer)
  }, [mode, active, game2D.phase, game2D.score, sound])

  function steer2D(dir: Direction2D) {
    if (game2D.phase !== 'running' || next2DRef.current) return
    const from = directions2D[game2D.direction]
    const to = directions2D[dir]
    if (from.x + to.x !== 0 || from.y + to.y !== 0) next2DRef.current = dir
  }

  function toggle2D() {
    if (game2D.phase === 'running') {
      next2DRef.current = null
      setGame2D((g) => ({ ...g, phase: 'paused' }))
    } else {
      setGame2D((g) =>
        g.phase === 'paused'
          ? { ...g, phase: 'running' }
          : { body: [132, 131, 130], food: 136, direction: 'ArrowRight', score: 0, phase: 'running' },
      )
      board2DRef.current?.focus()
    }
  }

  const phaseLabel = {
    ready: mode === '3d' ? 'Ready · Press Start' : 'Ready',
    running: 'Playing',
    paused: 'Paused',
    lost: 'Game Over!',
    won: 'Arena Cleared!',
  }[mode === '3d' ? hud.phase : game2D.phase]

  const buttonLabel = {
    ready: 'Start',
    running: 'Pause',
    paused: 'Resume',
    lost: 'Retry',
    won: 'Retry',
  }[mode === '3d' ? hud.phase : game2D.phase]

  return (
    <div className="retro-app arcade snake">
      <div className="snake-mode-bar">
        <span>Snakes</span>
        <div role="group" aria-label="Game mode">
          <button
            type="button"
            className={`retro-button${mode === '3d' ? ' is-selected' : ''}`}
            aria-pressed={mode === '3d'}
            onClick={() => setMode('3d')}
          >
            3D Hex
          </button>
          <button
            type="button"
            className={`retro-button${mode === '2d' ? ' is-selected' : ''}`}
            aria-pressed={mode === '2d'}
            onClick={() => setMode('2d')}
          >
            Classic 2D
          </button>
        </div>
      </div>

      {mode === '3d' ? (
        <div
          className="snake-nokia-machine"
          role="group"
          aria-label="Nokia 3D Snakes"
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
              event.preventDefault()
              queueTurn(-1)
            } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
              event.preventDefault()
              queueTurn(1)
            } else if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
              event.preventDefault()
              boostRef.current = true
            } else if (event.code === 'Space' && !event.repeat) {
              event.preventDefault()
              startOrToggle3D()
            }
          }}
          onKeyUp={(event) => {
            if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
              boostRef.current = false
            }
          }}
        >
          <div className="snake-nokia-viewport">
            <canvas
              ref={canvasRef}
              width={460}
              height={290}
              tabIndex={0}
              className="snake-nokia-canvas"
              aria-label="3D hexagonal snake arena. Press Left or Right arrows to turn 60 degrees."
            />

            {/* Nokia Snakes HUD Overlay */}
            <div className="snake-nokia-hud" aria-hidden="true">
              <div className="hud-top-left">{String(hud.eaten * 10 + 10).padStart(4, '0')}</div>
              <div className="hud-top-center">
                <div className="hud-score-row">
                  <span className="hud-score-digits">{String(hud.score).padStart(6, '0')}</span>
                  {hud.multiplier > 1 && <span className="hud-mult">x{hud.multiplier}</span>}
                </div>
                <div className="hud-combo-bar">
                  <span style={{ width: `${Math.round(hud.comboTimer * 100)}%` }} />
                </div>
              </div>
              <div className="hud-top-right">BEST {String(best).padStart(4, '0')}</div>
              <div className="hud-bottom-right">
                <div>{formatClock(hud.elapsedSec)}</div>
                <div>02:00</div>
              </div>
            </div>

            {hud.phase !== 'running' && (
              <div className="snake-nokia-overlay">
                <p>{phaseLabel}</p>
                <button type="button" className="retro-button" onClick={startOrToggle3D}>
                  {buttonLabel}
                </button>
              </div>
            )}
          </div>

          <div className="snake-controls snake-controls--3d">
            <div className="snake-actions">
              <button className="retro-button snake-start-btn" type="button" onClick={startOrToggle3D}>
                {buttonLabel}
              </button>
            </div>
            <div className="snake-nokia-pad" role="group" aria-label="Turn controls">
              <button className="retro-button" type="button" onClick={() => queueTurn(-1)}>
                <svg className="snake-btn-arrow" viewBox="0 0 10 10" aria-hidden="true">
                  <polygon points="7,1 2,5 7,9" fill="currentColor" />
                </svg>
                <span>Left</span>
              </button>
              <button
                className="retro-button"
                type="button"
                onPointerDown={() => {
                  boostRef.current = true
                }}
                onPointerUp={() => {
                  boostRef.current = false
                }}
                onPointerLeave={() => {
                  boostRef.current = false
                }}
              >
                <svg className="snake-btn-arrow" viewBox="0 0 10 10" aria-hidden="true">
                  <polygon points="5,2 1,8 9,8" fill="currentColor" />
                </svg>
                <span>Boost</span>
              </button>
              <button className="retro-button" type="button" onClick={() => queueTurn(1)}>
                <span>Right</span>
                <svg className="snake-btn-arrow" viewBox="0 0 10 10" aria-hidden="true">
                  <polygon points="3,1 8,5 3,9" fill="currentColor" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="arcade-machine"
          role="group"
          aria-label="Classic Snake game"
          onKeyDown={(event) => {
            const direction = directionKeys2D.find((key) => key === event.key)
            if (direction) {
              event.preventDefault()
              steer2D(direction)
            }
            if (event.code === 'Space' && !event.repeat && event.target === board2DRef.current) {
              event.preventDefault()
              toggle2D()
            }
          }}
        >
          <div className="snake-console" tabIndex={0} ref={board2DRef} aria-label="Game board">
            <div className="snake-score">
              <span>Score {game2D.score}</span>
              <span>Best {best}</span>
            </div>
            <div className="snake-grid" aria-hidden="true">
              {Array.from({ length: SIZE }, (_, index) => (
                <span
                  key={index}
                  className={
                    game2D.body[0] === index
                      ? 'snake-head'
                      : game2D.body.includes(index)
                        ? 'snake-body'
                        : game2D.food === index
                          ? 'snake-food'
                          : undefined
                  }
                />
              ))}
            </div>
          </div>
          <div className="snake-controls">
            <div className="snake-actions">
              <button className="retro-button snake-start-btn" type="button" onClick={toggle2D}>
                {buttonLabel}
              </button>
            </div>
            <div className="snake-directions" role="group" aria-label="Steer the snake">
              {directionKeys2D.map((key) => (
                <button
                  className="retro-button"
                  type="button"
                  key={key}
                  aria-label={directions2D[key].name}
                  onClick={() => steer2D(key)}
                >
                  {directions2D[key].symbol}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <p className="arcade-help">
        {mode === '3d' ? '← / → turn 60° · ↑ Boost · Space pause' : 'Arrow keys to steer · Space to pause'}
      </p>
    </div>
  )
}

// ─── 3D Curved Planet Hex Renderer ───
function renderNokia3D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  g: HexGame,
  cam: { x: number; z: number; angle: number },
  visHeadX: number,
  visHeadZ: number,
  nowMs: number,
) {
  ctx.fillStyle = '#020406'
  ctx.fillRect(0, 0, w, h)

  // Subtle green atmospheric glow behind curved dome horizon
  const sky = ctx.createRadialGradient(w * 0.5, h * 0.65, 20, w * 0.5, h * 0.55, w * 0.58)
  sky.addColorStop(0, '#0f3f24')
  sky.addColorStop(0.65, '#071d14')
  sky.addColorStop(1, '#020406')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  // Forward direction unit vector (fwdX, fwdZ) and right vector (rightX, rightZ)
  const fwdX = Math.cos(cam.angle)
  const fwdZ = Math.sin(cam.angle)
  const rightX = -fwdZ
  const rightZ = fwdX

  const camPosX = cam.x - fwdX * 4.1
  const camPosZ = cam.z - fwdZ * 4.1
  const camHeight = 2.95
  const pitchSin = 0.44
  const pitchCos = Math.sqrt(1 - pitchSin * pitchSin)
  const focal = w * 0.92

  function project(wx: number, wy: number, wz: number): { sx: number; sy: number; depth: number } | null {
    const dx = wx - camPosX
    const dz = wz - camPosZ
    const localX = dx * rightX + dz * rightZ
    const localZ = dx * fwdX + dz * fwdZ

    // Spherical dome drop off based on distance from camera focus point
    const relHeadX = wx - cam.x
    const relHeadZ = wz - cam.z
    const domeDrop = 0.0175 * (relHeadX * relHeadX + relHeadZ * relHeadZ)
    const localY = wy - domeDrop - camHeight

    // Pitch camera down
    const rotY = localY * pitchCos + localZ * pitchSin
    const rotZ = -localY * pitchSin + localZ * pitchCos

    if (rotZ <= 0.4) return null
    const sx = w * 0.5 + (localX * focal) / rotZ
    const sy = h * 0.55 - (rotY * focal) / rotZ
    return { sx, sy, depth: rotZ }
  }

  // Gather & sort hex tiles back-to-front
  const drawTiles: Array<{
    q: number
    r: number
    kind: TileKind
    depth: number
    pts: Array<{ sx: number; sy: number }>
  }> = []

  for (const tile of HEX_MAP.values()) {
    const center = axialToWorld(tile.q, tile.r)
    const cp = project(center.x, 0, center.z)
    if (!cp || cp.depth > 28) continue

    const pts: Array<{ sx: number; sy: number }> = []
    let valid = true
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i
      const vx = center.x + 0.96 * Math.cos(a)
      const vz = center.z + 0.96 * Math.sin(a)
      const pv = project(vx, 0, vz)
      if (!pv) {
        valid = false
        break
      }
      pts.push({ sx: pv.sx, sy: pv.sy })
    }
    if (valid) {
      drawTiles.push({ q: tile.q, r: tile.r, kind: tile.kind, depth: cp.depth, pts })
    }
  }

  drawTiles.sort((a, b) => b.depth - a.depth)

  for (const t of drawTiles) {
    const shade = Math.max(0.22, Math.min(1, 1.15 - t.depth / 22))
    let fill: string
    if (t.kind === 'hole') {
      fill = '#03080b'
    } else if (t.kind === 'red') {
      fill = `rgb(${Math.round(220 * shade)}, ${Math.round(78 * shade)}, ${Math.round(58 * shade)})`
    } else if (t.kind === 'lime') {
      fill = `rgb(${Math.round(145 * shade)}, ${Math.round(205 * shade)}, ${Math.round(56 * shade)})`
    } else if (t.kind === 'blue') {
      fill = `rgb(${Math.round(28 * shade)}, ${Math.round(92 * shade)}, ${Math.round(135 * shade)})`
    } else {
      fill = `rgb(${Math.round(34 * shade)}, ${Math.round(212 * shade)}, ${Math.round(92 * shade)})`
    }

    ctx.beginPath()
    ctx.moveTo(t.pts[0].sx, t.pts[0].sy)
    for (let i = 1; i < 6; i++) ctx.lineTo(t.pts[i].sx, t.pts[i].sy)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.lineWidth = Math.max(1, (1.8 * 6) / t.depth)
    ctx.strokeStyle = t.kind === 'hole' ? '#0b2218' : '#09140e'
    ctx.stroke()
  }

  // Draw glowing Food crystal
  const foodWorld = axialToWorld(g.food.q, g.food.r)
  const pulse = 0.25 + 0.1 * Math.sin(nowMs * 0.007)
  const fp = project(foodWorld.x, 0.35 + pulse * 0.3, foodWorld.z)
  if (fp) {
    const r = Math.max(4, (0.48 * focal) / fp.depth)
    const glow = ctx.createRadialGradient(fp.sx, fp.sy, 1, fp.sx, fp.sy, r * 2.1)
    glow.addColorStop(0, '#a5f3fc')
    glow.addColorStop(0.45, '#22d3ee')
    glow.addColorStop(1, 'rgba(34,211,238,0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(fp.sx, fp.sy, r * 2.1, 0, Math.PI * 2)
    ctx.fill()

    // Diamond crystal
    ctx.beginPath()
    ctx.moveTo(fp.sx, fp.sy - r * 1.15)
    ctx.lineTo(fp.sx + r * 0.85, fp.sy)
    ctx.lineTo(fp.sx, fp.sy + r * 0.9)
    ctx.lineTo(fp.sx - r * 0.85, fp.sy)
    ctx.closePath()
    ctx.fillStyle = '#e0f2fe'
    ctx.fill()
    ctx.strokeStyle = '#06b6d4'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  // Draw 3D Segmented Snake back-to-front (tail -> head)
  const segPoints: Array<{ x: number; z: number; isHead: boolean }> = []
  for (let i = g.body.length - 1; i >= 1; i--) {
    const pos = axialToWorld(g.body[i].q, g.body[i].r)
    segPoints.push({ x: pos.x, z: pos.z, isHead: false })
  }
  segPoints.push({ x: visHeadX, z: visHeadZ, isHead: true })

  for (let i = 0; i < segPoints.length; i++) {
    const cur = segPoints[i]
    const p = project(cur.x, 0.28, cur.z)
    if (!p) continue

    const rad = Math.max(4, (0.46 * focal) / p.depth)

    if (i > 0) {
      const prev = segPoints[i - 1]
      const pp = project(prev.x, 0.28, prev.z)
      if (pp) {
        // Metallic segment spine + cyan neon rails
        ctx.lineCap = 'round'
        ctx.strokeStyle = '#38f2ff'
        ctx.lineWidth = rad * 1.55
        ctx.beginPath()
        ctx.moveTo(pp.sx, pp.sy)
        ctx.lineTo(p.sx, p.sy)
        ctx.stroke()

        ctx.strokeStyle = '#364147'
        ctx.lineWidth = rad * 1.25
        ctx.beginPath()
        ctx.moveTo(pp.sx, pp.sy)
        ctx.lineTo(p.sx, p.sy)
        ctx.stroke()
      }
    }

    if (cur.isHead) {
      // Wedge diamond head pointing forward
      const tip = project(cur.x + fwdX * 0.85, 0.26, cur.z + fwdZ * 0.85)
      const leftWing = project(cur.x - fwdX * 0.15 - rightX * 0.68, 0.24, cur.z - fwdZ * 0.15 - rightZ * 0.68)
      const rightWing = project(cur.x - fwdX * 0.15 + rightX * 0.68, 0.24, cur.z - fwdZ * 0.15 + rightZ * 0.68)
      const back = project(cur.x - fwdX * 0.35, 0.36, cur.z - fwdZ * 0.35)
      if (tip && leftWing && rightWing && back) {
        ctx.beginPath()
        ctx.moveTo(tip.sx, tip.sy)
        ctx.lineTo(rightWing.sx, rightWing.sy)
        ctx.lineTo(back.sx, back.sy)
        ctx.lineTo(leftWing.sx, leftWing.sy)
        ctx.closePath()
        ctx.fillStyle = '#1f2933'
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = '#4ef2ff'
        ctx.stroke()
      }
    } else {
      ctx.beginPath()
      ctx.arc(p.sx, p.sy, rad * 0.64, 0, Math.PI * 2)
      ctx.fillStyle = i % 2 === 0 ? '#475569' : '#334155'
      ctx.fill()
      ctx.lineWidth = 1.4
      ctx.strokeStyle = '#38f2ff'
      ctx.stroke()
    }
  }
}
