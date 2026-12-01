import { useEffect, useRef, useState } from 'react'
import { useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import { loadBest, saveHigh } from './scores'
import './games.css'

const N = 20
const CELL = 14
type P = { x: number; y: number }
type Dir = 'up' | 'down' | 'left' | 'right'
const DELTA: Record<Dir, P> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }
const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' }
const KEYS: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' }

function food(snake: P[]): P {
  for (;;) {
    const p = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }
    if (!snake.some((s) => s.x === p.x && s.y === p.y)) return p
  }
}

export default function Snake({ active }: AppProps) {
  const os = useOs()
  const canvas = useRef<HTMLCanvasElement>(null)
  const game = useRef({ snake: [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }], dir: 'right' as Dir, queue: [] as Dir[], food: { x: 14, y: 10 } })
  const [state, setState] = useState<'ready' | 'playing' | 'paused' | 'over'>('ready')
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(0)
  const touch = useRef<P | null>(null)

  useEffect(() => setBest(loadBest('snake') ?? 0), [])

  const steer = (dir: Dir) => {
    const g = game.current
    const last = g.queue[g.queue.length - 1] ?? g.dir
    if (dir !== last && dir !== OPPOSITE[last] && g.queue.length < 3) g.queue.push(dir)
    if (state === 'ready') setState('playing')
  }

  const restart = () => {
    game.current = { snake: [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }], dir: 'right', queue: [], food: { x: 14, y: 10 } }
    setScore(0)
    setState('ready')
  }

  const draw = () => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const g = game.current
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, N * CELL, N * CELL)
    ctx.fillStyle = '#003000'
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if ((x + y) % 2) ctx.fillRect(x * CELL, y * CELL, CELL, CELL)
    // Food: a red apple with a highlight.
    ctx.fillStyle = '#ff0000'
    ctx.fillRect(g.food.x * CELL + 3, g.food.y * CELL + 3, CELL - 6, CELL - 5)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(g.food.x * CELL + 4, g.food.y * CELL + 4, 2, 2)
    ctx.fillStyle = '#00ff00'
    ctx.fillRect(g.food.x * CELL + 7, g.food.y * CELL + 1, 2, 3)
    g.snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? '#ffff00' : '#00c000'
      ctx.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2)
      ctx.fillStyle = i === 0 ? '#ffffc0' : '#00ff00'
      ctx.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, 2)
    })
    if (state !== 'playing') {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'
      ctx.fillRect(0, N * CELL / 2 - 18, N * CELL, 36)
      ctx.fillStyle = '#fff'
      ctx.font = "12px 'L98 Pixel', monospace"
      ctx.textAlign = 'center'
      ctx.fillText(state === 'over' ? 'GAME OVER — press Space' : state === 'paused' ? 'PAUSED — press P' : 'Press an arrow key to start', (N * CELL) / 2, N * CELL / 2 + 4)
    }
  }

  useEffect(draw)

  useEffect(() => {
    if (state !== 'playing') return
    const speed = Math.max(55, 150 - score * 3)
    const id = window.setInterval(() => {
      const g = game.current
      if (g.queue.length) g.dir = g.queue.shift()!
      const head = { x: g.snake[0].x + DELTA[g.dir].x, y: g.snake[0].y + DELTA[g.dir].y }
      const dead = head.x < 0 || head.y < 0 || head.x >= N || head.y >= N || g.snake.some((s) => s.x === head.x && s.y === head.y)
      if (dead) {
        setState('over')
        os.sound('error')
        if (saveHigh('snake', score)) setBest(score)
        return
      }
      g.snake.unshift(head)
      if (head.x === g.food.x && head.y === g.food.y) {
        g.food = food(g.snake)
        setScore((s) => s + 1)
        os.sound('click')
      } else g.snake.pop()
      draw()
    }, speed)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, score])

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as Element).closest('input, textarea')) return
      const dir = KEYS[e.key]
      if (dir) {
        e.preventDefault()
        if (state === 'over') return
        steer(dir)
      } else if (e.key === 'p' || e.key === 'P') setState((s) => (s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s))
      else if (e.key === ' ' || e.key === 'F2') {
        e.preventDefault()
        restart()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="game">
      <MenuBar
        menus={[
          { label: '&Game', items: [{ label: '&New', shortcut: 'F2', onSelect: restart }, { label: '&Pause', shortcut: 'P', disabled: state !== 'playing' && state !== 'paused', onSelect: () => setState((s) => (s === 'playing' ? 'paused' : 'playing')) }, 'sep', { label: 'E&xit', onSelect: () => os.wm.closeApp('snake') }] },
          { label: '&Help', items: [{ label: '&How to Play', onSelect: () => void os.msgBox({ title: 'Snake', icon: 'info', text: 'Arrow keys or WASD to steer. Swipe on touch screens.\nEat the apples, avoid the walls and yourself.\nP pauses, Space restarts.' }) }] },
        ]}
      />
      <div className="game-body">
        <div className="game-board">
          <canvas
            ref={canvas}
            width={N * CELL}
            height={N * CELL}
            onPointerDown={(e) => (touch.current = { x: e.clientX, y: e.clientY })}
            onPointerUp={(e) => {
              const t = touch.current
              touch.current = null
              if (!t) return
              const dx = e.clientX - t.x
              const dy = e.clientY - t.y
              if (Math.abs(dx) + Math.abs(dy) < 16) {
                if (state === 'over') restart()
                return
              }
              steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up')
            }}
          />
        </div>
        <div className="game-side">
          <div className="game-stat">
            Score <b>{String(score).padStart(4, '0')}</b>
          </div>
          <div className="game-stat">
            Best <b>{String(Math.max(best, score)).padStart(4, '0')}</b>
          </div>
          <button type="button" className="btn" onClick={restart}>
            New Game
          </button>
        </div>
      </div>
      <div className="game-pad">
        <span />
        <button type="button" className="btn" aria-label="Up" onClick={() => steer('up')}>▲</button>
        <span />
        <button type="button" className="btn" aria-label="Left" onClick={() => steer('left')}>◀</button>
        <button type="button" className="btn" aria-label="Down" onClick={() => steer('down')}>▼</button>
        <button type="button" className="btn" aria-label="Right" onClick={() => steer('right')}>▶</button>
      </div>
    </div>
  )
}
