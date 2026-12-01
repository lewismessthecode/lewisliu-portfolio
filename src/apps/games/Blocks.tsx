import { useEffect, useRef, useState } from 'react'
import { useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import { loadBest, saveHigh } from './scores'
import './games.css'

const W = 10
const H = 20
const C = 16
type Shape = number[][]
const PIECES: Array<{ shape: Shape; color: [string, string, string] }> = [
  { shape: [[1, 1, 1, 1]], color: ['#00ffff', '#ffffff', '#008080'] },
  { shape: [[1, 1], [1, 1]], color: ['#ffff00', '#ffffc0', '#808000'] },
  { shape: [[0, 1, 0], [1, 1, 1]], color: ['#ff00ff', '#ffc0ff', '#800080'] },
  { shape: [[0, 1, 1], [1, 1, 0]], color: ['#00ff00', '#c0ffc0', '#008000'] },
  { shape: [[1, 1, 0], [0, 1, 1]], color: ['#ff0000', '#ffc0c0', '#800000'] },
  { shape: [[1, 0, 0], [1, 1, 1]], color: ['#0000ff', '#8080ff', '#000080'] },
  { shape: [[0, 0, 1], [1, 1, 1]], color: ['#ff8000', '#ffd0a0', '#804000'] },
]

interface Piece {
  kind: number
  shape: Shape
  x: number
  y: number
}

const rotate = (s: Shape): Shape => s[0].map((_, i) => s.map((row) => row[i]).reverse())

function spawn(kind: number): Piece {
  const shape = PIECES[kind].shape
  return { kind, shape, x: Math.floor((W - shape[0].length) / 2), y: 0 }
}

function collides(board: number[][], p: Piece): boolean {
  return p.shape.some((row, dy) => row.some((v, dx) => v && (p.x + dx < 0 || p.x + dx >= W || p.y + dy >= H || (p.y + dy >= 0 && board[p.y + dy][p.x + dx]))))
}

function bag(): number[] {
  const b = [0, 1, 2, 3, 4, 5, 6]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

function cell(ctx: CanvasRenderingContext2D, x: number, y: number, kind: number, size = C) {
  const [face, hi, sh] = PIECES[kind].color
  ctx.fillStyle = face
  ctx.fillRect(x, y, size, size)
  ctx.fillStyle = hi
  ctx.fillRect(x, y, size, 2)
  ctx.fillRect(x, y, 2, size)
  ctx.fillStyle = sh
  ctx.fillRect(x, y + size - 2, size, 2)
  ctx.fillRect(x + size - 2, y, 2, size)
}

export default function Blocks({ active }: AppProps) {
  const os = useOs()
  const canvas = useRef<HTMLCanvasElement>(null)
  const preview = useRef<HTMLCanvasElement>(null)
  const g = useRef({ board: Array.from({ length: H }, () => Array<number>(W).fill(0)), piece: spawn(0), queue: bag(), next: 0 })
  const [state, setState] = useState<'ready' | 'playing' | 'paused' | 'over'>('ready')
  const [stats, setStats] = useState({ score: 0, lines: 0, level: 1 })
  const [best, setBest] = useState(0)
  const [, force] = useState(0)

  useEffect(() => setBest(loadBest('blocks') ?? 0), [])

  const takeNext = () => {
    const s = g.current
    if (s.queue.length < 2) s.queue.push(...bag())
    return s.queue.shift()!
  }

  const restart = () => {
    const s = g.current
    s.board = Array.from({ length: H }, () => Array<number>(W).fill(0))
    s.queue = bag()
    s.piece = spawn(takeNext())
    s.next = s.queue[0]
    setStats({ score: 0, lines: 0, level: 1 })
    setState('playing')
  }

  const lock = () => {
    const s = g.current
    s.piece.shape.forEach((row, dy) => row.forEach((v, dx) => v && s.piece.y + dy >= 0 && (s.board[s.piece.y + dy][s.piece.x + dx] = s.piece.kind + 1)))
    const kept = s.board.filter((row) => row.some((v) => !v))
    const cleared = H - kept.length
    s.board = [...Array.from({ length: cleared }, () => Array<number>(W).fill(0)), ...kept]
    if (cleared) {
      os.sound(cleared >= 4 ? 'tada' : 'click')
      setStats((st) => {
        const lines = st.lines + cleared
        return { lines, level: 1 + Math.floor(lines / 10), score: st.score + [0, 40, 100, 300, 1200][cleared] * st.level }
      })
    }
    s.piece = spawn(takeNext())
    s.next = s.queue[0]
    if (collides(s.board, s.piece)) {
      setState('over')
      os.sound('error')
      setStats((st) => {
        if (saveHigh('blocks', st.score)) setBest(st.score)
        return st
      })
    }
  }

  const move = (dx: number, dy: number): boolean => {
    const s = g.current
    const p = { ...s.piece, x: s.piece.x + dx, y: s.piece.y + dy }
    if (collides(s.board, p)) return false
    s.piece = p
    force((n) => n + 1)
    return true
  }

  const turn = () => {
    const s = g.current
    const shape = rotate(s.piece.shape)
    for (const kick of [0, -1, 1, -2, 2]) {
      const p = { ...s.piece, shape, x: s.piece.x + kick }
      if (!collides(s.board, p)) {
        s.piece = p
        force((n) => n + 1)
        return
      }
    }
  }

  const drop = () => {
    let n = 0
    while (move(0, 1)) n++
    setStats((st) => ({ ...st, score: st.score + n * 2 }))
    lock()
    force((x) => x + 1)
  }

  useEffect(() => {
    if (state !== 'playing') return
    const id = window.setInterval(() => {
      if (!move(0, 1)) lock()
    }, Math.max(80, 700 - (stats.level - 1) * 60))
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, stats.level])

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as Element).closest('input, textarea')) return
      if (e.key === 'F2') {
        e.preventDefault()
        return restart()
      }
      if (e.key === 'p' || e.key === 'P') return setState((s) => (s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s))
      if (state !== 'playing') {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          restart()
        }
        return
      }
      const actions: Record<string, () => void> = {
        ArrowLeft: () => move(-1, 0),
        ArrowRight: () => move(1, 0),
        ArrowDown: () => move(0, 1) && setStats((st) => ({ ...st, score: st.score + 1 })),
        ArrowUp: turn,
        x: turn,
        ' ': drop,
      }
      const act = actions[e.key]
      if (act) {
        e.preventDefault()
        act()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const s = g.current
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, W * C, H * C)
    ctx.fillStyle = '#101010'
    for (let x = 1; x < W; x++) ctx.fillRect(x * C, 0, 1, H * C)
    s.board.forEach((row, y) => row.forEach((v, x) => v && cell(ctx, x * C, y * C, v - 1)))
    if (state !== 'ready') {
      // Ghost piece
      let gy = s.piece.y
      while (!collides(s.board, { ...s.piece, y: gy + 1 })) gy++
      ctx.strokeStyle = '#808080'
      s.piece.shape.forEach((row, dy) => row.forEach((v, dx) => v && ctx.strokeRect((s.piece.x + dx) * C + 0.5, (gy + dy) * C + 0.5, C - 1, C - 1)))
      s.piece.shape.forEach((row, dy) => row.forEach((v, dx) => v && cell(ctx, (s.piece.x + dx) * C, (s.piece.y + dy) * C, s.piece.kind)))
    }
    if (state !== 'playing') {
      ctx.fillStyle = 'rgba(0,0,0,0.65)'
      ctx.fillRect(0, (H * C) / 2 - 20, W * C, 40)
      ctx.fillStyle = '#fff'
      ctx.font = "12px 'L98 Pixel', monospace"
      ctx.textAlign = 'center'
      ctx.fillText(state === 'over' ? 'GAME OVER' : state === 'paused' ? 'PAUSED' : 'BLOCKS', (W * C) / 2, (H * C) / 2 - 3)
      ctx.fillText(state === 'paused' ? 'press P' : 'press Space', (W * C) / 2, (H * C) / 2 + 12)
    }
    const pctx = preview.current?.getContext('2d')
    if (pctx) {
      pctx.fillStyle = '#000'
      pctx.fillRect(0, 0, 64, 48)
      if (state !== 'ready') {
        const shape = PIECES[s.next].shape
        const ox = (64 - shape[0].length * 12) / 2
        const oy = (48 - shape.length * 12) / 2
        shape.forEach((row, dy) => row.forEach((v, dx) => v && cell(pctx, ox + dx * 12, oy + dy * 12, s.next, 12)))
      }
    }
  })

  const pad = (label: string, act: () => void, text: string) => (
    <button type="button" className="btn" aria-label={label} onClick={() => (state === 'playing' ? act() : restart())}>
      {text}
    </button>
  )

  return (
    <div className="game">
      <MenuBar
        menus={[
          { label: '&Game', items: [{ label: '&New', shortcut: 'F2', onSelect: restart }, { label: '&Pause', shortcut: 'P', disabled: state !== 'playing' && state !== 'paused', onSelect: () => setState((s) => (s === 'playing' ? 'paused' : 'playing')) }, 'sep', { label: 'E&xit', onSelect: () => os.wm.closeApp('blocks') }] },
          { label: '&Help', items: [{ label: '&Controls', onSelect: () => void os.msgBox({ title: 'Blocks', icon: 'info', text: '← → move   ↑ / X rotate\n↓ soft drop   Space hard drop\nP pause   F2 new game' }) }] },
        ]}
      />
      <div className="game-body">
        <div className="game-board">
          <canvas ref={canvas} width={W * C} height={H * C} onClick={() => state !== 'playing' && restart()} />
        </div>
        <div className="game-side">
          <div className="game-stat">
            Next
            <canvas ref={preview} width={64} height={48} style={{ imageRendering: 'pixelated' }} />
          </div>
          <div className="game-stat">
            Score <b>{stats.score}</b>
          </div>
          <div className="game-stat">
            Lines <b>{stats.lines}</b>
          </div>
          <div className="game-stat">
            Level <b>{stats.level}</b>
          </div>
          <div className="game-stat">
            Best <b>{Math.max(best, stats.score)}</b>
          </div>
        </div>
      </div>
      <div className="game-pad">
        {pad('Rotate', turn, '⟳')}
        {pad('Hard drop', drop, '⤓')}
        {pad('Soft drop', () => move(0, 1), '▼')}
        {pad('Left', () => move(-1, 0), '◀')}
        <span />
        {pad('Right', () => move(1, 0), '▶')}
      </div>
    </div>
  )
}
