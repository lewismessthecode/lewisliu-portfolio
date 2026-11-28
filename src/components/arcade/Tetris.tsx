import { useCallback, useEffect, useRef, useState } from 'react'
import type { DesktopCue } from '../../lib/desktop-sound'
import { loadBest, saveBest } from './score'

const COLS = 10
const ROWS = 20
const BEST_KEY = 'lewisliu-tetris-best'

type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L'
type Cell = PieceType | null
type Phase = 'ready' | 'running' | 'paused' | 'lost'

const SHAPES: Record<PieceType, readonly (readonly [number, number])[][]> = {
  I: [
    [[0, 1], [1, 1], [2, 1], [3, 1]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
  ],
  O: [[[1, 0], [2, 0], [1, 1], [2, 1]]],
  T: [
    [[1, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [1, 2]],
    [[1, 0], [0, 1], [1, 1], [1, 2]],
  ],
  S: [
    [[1, 0], [2, 0], [0, 1], [1, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 2]],
  ],
  Z: [
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[2, 0], [1, 1], [2, 1], [1, 2]],
  ],
  J: [
    [[0, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 0], [1, 1], [0, 2], [1, 2]],
  ],
  L: [
    [[2, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 1], [0, 2]],
    [[0, 0], [1, 0], [1, 1], [1, 2]],
  ],
}

const COLORS: Record<PieceType, string> = {
  I: '#06b6d4',
  O: '#eab308',
  T: '#a855f7',
  S: '#22c55e',
  Z: '#ef4444',
  J: '#3b82f6',
  L: '#f97316',
}

const PIECE_TYPES: readonly PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L']
const SCORE_TABLE = [0, 100, 300, 500, 800] as const

type ActivePiece = {
  readonly type: PieceType
  readonly x: number
  readonly y: number
  readonly rot: number
}

function emptyBoard(): Cell[][] {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null))
}

function randomPiece(): PieceType {
  return PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)]
}

function cellsFor(piece: ActivePiece): [number, number][] {
  const rots = SHAPES[piece.type]
  const shape = rots[piece.rot % rots.length]
  return shape.map(([dx, dy]) => [piece.x + dx, piece.y + dy])
}

function collides(board: Cell[][], piece: ActivePiece): boolean {
  return cellsFor(piece).some(([x, y]) => x < 0 || x >= COLS || y >= ROWS || (y >= 0 && board[y][x] !== null))
}

function spawnPiece(type: PieceType): ActivePiece {
  return { type, x: 3, y: 0, rot: 0 }
}

export default function Tetris({
  active,
  sound,
}: {
  readonly active: boolean
  readonly sound: (cue: DesktopCue) => void
}) {
  const [board, setBoard] = useState<Cell[][]>(() => emptyBoard())
  const [current, setCurrent] = useState<ActivePiece>(() => spawnPiece(randomPiece()))
  const [nextType, setNextType] = useState<PieceType>(() => randomPiece())
  const [score, setScore] = useState(0)
  const [lines, setLines] = useState(0)
  const [best, setBest] = useState(0)
  const [phase, setPhase] = useState<Phase>('ready')
  const focusRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setBest(loadBest(BEST_KEY))
  }, [])

  useEffect(() => {
    if (!active) setPhase((p) => (p === 'running' ? 'paused' : p))
  }, [active])

  const level = Math.floor(lines / 10) + 1
  const dropMs = Math.max(110, 680 - (level - 1) * 55)

  const lockAndAdvance = useCallback(
    (pieceToLock: ActivePiece, bonusPoints = 0) => {
      const merged = board.map((row) => [...row])
      for (const [cx, cy] of cellsFor(pieceToLock)) {
        if (cy >= 0 && cy < ROWS && cx >= 0 && cx < COLS) {
          merged[cy][cx] = pieceToLock.type
        }
      }

      let cleared = 0
      const remaining = merged.filter((row) => {
        const full = row.every((cell) => cell !== null)
        if (full) cleared += 1
        return !full
      })
      while (remaining.length < ROWS) {
        remaining.unshift(Array<Cell>(COLS).fill(null))
      }

      const gained = (SCORE_TABLE[cleared] ?? 800) * level + bonusPoints
      const nextScore = score + gained
      setBoard(remaining)
      setScore(nextScore)
      if (cleared > 0) {
        setLines((l) => l + cleared)
        sound('win')
      } else {
        sound('click')
      }
      if (nextScore > best) {
        setBest(nextScore)
        saveBest(nextScore, BEST_KEY)
      }

      const upcoming = spawnPiece(nextType)
      setNextType(randomPiece())
      if (collides(remaining, upcoming)) {
        setPhase('lost')
        sound('lose')
      } else {
        setCurrent(upcoming)
      }
    },
    [best, board, level, nextType, score, sound],
  )

  const stepDown = useCallback(() => {
    const moved = { ...current, y: current.y + 1 }
    if (!collides(board, moved)) {
      setCurrent(moved)
    } else {
      lockAndAdvance(current)
    }
  }, [board, current, lockAndAdvance])

  useEffect(() => {
    if (!active || phase !== 'running') return
    const id = window.setInterval(stepDown, dropMs)
    return () => window.clearInterval(id)
  }, [active, phase, stepDown, dropMs])

  function startOrToggle() {
    if (phase === 'ready' || phase === 'lost') {
      setBoard(emptyBoard())
      setCurrent(spawnPiece(randomPiece()))
      setNextType(randomPiece())
      setScore(0)
      setLines(0)
      setPhase('running')
      focusRef.current?.focus()
      return
    }
    setPhase((p) => (p === 'running' ? 'paused' : 'running'))
    focusRef.current?.focus()
  }

  function moveHorizontal(dx: number) {
    if (phase !== 'running') return
    const candidate = { ...current, x: current.x + dx }
    if (!collides(board, candidate)) setCurrent(candidate)
  }

  function rotateCurrent() {
    if (phase !== 'running') return
    const rots = SHAPES[current.type]
    const nextRot = (current.rot + 1) % rots.length
    for (const kickX of [0, -1, 1, -2, 2]) {
      const candidate = { ...current, rot: nextRot, x: current.x + kickX }
      if (!collides(board, candidate)) {
        setCurrent(candidate)
        return
      }
    }
  }

  function hardDrop() {
    if (phase !== 'running') return
    let y = current.y
    while (!collides(board, { ...current, y: y + 1 })) y += 1
    const dropped = (y - current.y) * 2
    lockAndAdvance({ ...current, y }, dropped)
  }

  // Compute ghost Y and rendered overlay cells
  let ghostY = current.y
  if (phase === 'running' || phase === 'paused') {
    while (!collides(board, { ...current, y: ghostY + 1 })) ghostY += 1
  }
  const activeCells = new Set(cellsFor(current).map(([x, y]) => `${x},${y}`))
  const ghostCells = new Set(cellsFor({ ...current, y: ghostY }).map(([x, y]) => `${x},${y}`))
  const nextShape = SHAPES[nextType][0]

  const btnLabel =
    phase === 'running' ? 'Pause' : phase === 'paused' ? 'Resume' : phase === 'lost' ? 'Retry' : 'Start'

  return (
    <div
      className="retro-app arcade tetris-app"
      ref={focusRef}
      tabIndex={0}
      role="group"
      aria-label="Tetris game"
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
          event.preventDefault()
          moveHorizontal(-1)
        } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
          event.preventDefault()
          moveHorizontal(1)
        } else if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
          event.preventDefault()
          rotateCurrent()
        } else if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
          event.preventDefault()
          if (phase === 'running') stepDown()
        } else if (event.code === 'Space') {
          event.preventDefault()
          if (phase === 'running') hardDrop()
          else startOrToggle()
        } else if (event.key === 'p' || event.key === 'P') {
          event.preventDefault()
          if (phase === 'running' || phase === 'paused') startOrToggle()
        }
      }}
    >
      <div className="tetris-layout">
        <div className="tetris-board-wrap">
          <div className="tetris-board" aria-label="Tetris playfield">
            {board.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const key = `${cIdx},${rIdx}`
                const activeHit = phase !== 'ready' && activeCells.has(key)
                const ghostHit = !activeHit && phase === 'running' && ghostCells.has(key)
                const color = activeHit ? COLORS[current.type] : cell ? COLORS[cell] : undefined
                return (
                  <span
                    key={key}
                    className={`tetris-cell${color ? ' is-filled' : ghostHit ? ' is-ghost' : ''}`}
                    style={color ? { backgroundColor: color } : undefined}
                  />
                )
              }),
            )}
          </div>
          {phase !== 'running' && (
            <div className="tetris-overlay">
              <p>{phase === 'lost' ? 'Game Over' : phase === 'paused' ? 'Paused' : 'TETRIS'}</p>
              <button type="button" className="retro-button" onClick={startOrToggle}>
                {btnLabel}
              </button>
            </div>
          )}
        </div>

        <aside className="tetris-sidebar">
          <div className="tetris-panel win98-inset">
            <span className="tetris-panel-title">NEXT</span>
            <div className="tetris-next-grid" aria-label={`Next piece: ${nextType}`}>
              {Array.from({ length: 16 }, (_, idx) => {
                const x = idx % 4
                const y = Math.floor(idx / 4)
                const filled = nextShape.some(([sx, sy]) => sx === x && sy === y)
                return (
                  <span
                    key={idx}
                    className={filled ? 'tetris-cell is-filled' : 'tetris-cell'}
                    style={filled ? { backgroundColor: COLORS[nextType] } : undefined}
                  />
                )
              })}
            </div>
          </div>

          <div className="tetris-panel win98-inset">
            <div className="tetris-stat">
              <span>Score</span>
              <strong>{score}</strong>
            </div>
            <div className="tetris-stat">
              <span>Lines</span>
              <strong>{lines}</strong>
            </div>
            <div className="tetris-stat">
              <span>Level</span>
              <strong>{level}</strong>
            </div>
            <div className="tetris-stat">
              <span>Best</span>
              <strong>{best}</strong>
            </div>
          </div>

          <button type="button" className="retro-button" onClick={startOrToggle}>
            {btnLabel}
          </button>

          <div className="tetris-pad" role="group" aria-label="Tetris controls">
            <button type="button" className="retro-button" onClick={rotateCurrent} title="Rotate (Up)">
              ↻
            </button>
            <div className="tetris-pad-row">
              <button type="button" className="retro-button" onClick={() => moveHorizontal(-1)} title="Left">
                ◀
              </button>
              <button type="button" className="retro-button" onClick={() => phase === 'running' && stepDown()} title="Soft drop">
                ▼
              </button>
              <button type="button" className="retro-button" onClick={() => moveHorizontal(1)} title="Right">
                ▶
              </button>
            </div>
            <button type="button" className="retro-button" onClick={hardDrop} title="Hard drop (Space)">
              Drop
            </button>
          </div>
        </aside>
      </div>
      <p className="arcade-help">← / → Move · ↑ Rotate · ↓ Drop · Space Hard Drop</p>
    </div>
  )
}
