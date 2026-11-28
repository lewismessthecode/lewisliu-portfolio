import { useEffect, useRef, useState } from 'react'
import type { DesktopCue } from '../../lib/desktop-sound'

const SIZE = 9
const MINES = 10
const CELLS = Array.from({ length: SIZE * SIZE }, (_, index) => index)

function neighbors(index: number) {
  return CELLS.filter((other) => other !== index &&
    Math.abs(other % SIZE - index % SIZE) <= 1 &&
    Math.abs(Math.floor(other / SIZE) - Math.floor(index / SIZE)) <= 1)
}

const adjacent = CELLS.map(neighbors)

function plantMines(first: number) {
  const choices = CELLS.filter((index) => index !== first && !adjacent[first].includes(index))
  const mines = new Set<number>()
  for (let count = 0; count < MINES; count++) {
    const [mine] = choices.splice(Math.floor(Math.random() * choices.length), 1)
    mines.add(mine)
  }
  return mines
}

type Field = {
  readonly mines: ReadonlySet<number>
  readonly visible: ReadonlySet<number>
  readonly flags: ReadonlySet<number>
} & ({ readonly phase: 'ready' | 'playing' | 'won' } | { readonly phase: 'lost'; readonly hit: number })

const newField = (): Field => ({ mines: new Set(), visible: new Set(), flags: new Set(), phase: 'ready' })

export default function Minesweeper({ active, sound }: { readonly active: boolean; readonly sound: (cue: DesktopCue) => void }) {
  const [field, setField] = useState(newField)
  const [seconds, setSeconds] = useState(0)
  const [flagMode, setFlagMode] = useState(false)
  const [focused, setFocused] = useState(0)
  const cells = useRef<Array<HTMLButtonElement | null>>([])
  const finished = field.phase === 'won' || field.phase === 'lost'

  useEffect(() => {
    if (!active || field.phase !== 'playing') return
    const timer = window.setInterval(() => setSeconds((value) => Math.min(999, value + 1)), 1000)
    return () => window.clearInterval(timer)
  }, [active, field.phase])

  function toggleFlag(index: number) {
    if (finished || field.visible.has(index)) return
    const flags = new Set(field.flags)
    if (flags.has(index)) flags.delete(index)
    else if (flags.size < MINES) flags.add(index)
    else return
    setField({ ...field, flags })
    sound('click')
  }

  function reveal(index: number) {
    if (finished || field.flags.has(index) || field.visible.has(index)) return
    const mines = field.phase === 'ready' ? plantMines(index) : field.mines
    if (mines.has(index)) {
      setField({ ...field, phase: 'lost', hit: index })
      sound('lose')
      return
    }
    const visible = new Set(field.visible)
    const pending = [index]
    while (pending.length) {
      const cell = pending.pop()
      if (cell === undefined || visible.has(cell) || field.flags.has(cell) || mines.has(cell)) continue
      visible.add(cell)
      if (!adjacent[cell].some((other) => mines.has(other))) pending.push(...adjacent[cell])
    }
    const won = visible.size === CELLS.length - MINES
    setField({ mines, visible, flags: field.flags, phase: won ? 'won' : 'playing' })
    sound(won ? 'score' : 'click')
  }

  const status = field.phase === 'won' ? 'Minefield cleared!' : field.phase === 'lost' ? 'You hit a mine.' : flagMode ? 'Tap a square to place or remove a flag.' : 'Choose a square to reveal.'
  return <div className="retro-app arcade minesweeper">
    <div className="arcade-machine mine-game win98-outset">
      <div className="mine-dashboard win98-inset">
        <div><output className="arcade-digits" aria-label="Mines remaining">{String(field.phase === 'won' ? 0 : MINES - field.flags.size).padStart(3, '0')}</output></div>
        <button className="retro-button mine-face" type="button" aria-label="New minefield" onClick={() => { setField(newField()); setSeconds(0); setFlagMode(false) }}>{field.phase === 'lost' ? '☹' : field.phase === 'won' ? '★' : '☺'}</button>
        <div><output className="arcade-digits" aria-label="Time elapsed" aria-live="off">{String(seconds).padStart(3, '0')}</output></div>
      </div>
      <div className="mine-grid win98-inset" role="group" aria-label="Minefield">
        {CELLS.map((index) => {
          const isVisible = field.visible.has(index)
          const isMine = finished && field.mines.has(index)
          const flagged = field.flags.has(index)
          const count = isVisible ? adjacent[index].filter((other) => field.mines.has(other)).length : 0
          const symbol = isMine && field.phase === 'lost' ? '✸' : flagged || isMine ? '⚑' : count || ''
          const label = isVisible ? `${count} adjacent mines` : isMine ? 'mine' : flagged ? 'flagged' : 'covered'
          return <button key={index} ref={(button) => { cells.current[index] = button }} type="button"
            className={`mine-cell${isVisible || isMine ? ' mine-cell--open' : ''}`} data-count={count}
            data-hit={field.phase === 'lost' && field.hit === index} data-flagged={symbol === '⚑'}
            aria-label={`Row ${Math.floor(index / SIZE) + 1}, column ${index % SIZE + 1}: ${label}`} tabIndex={focused === index ? 0 : -1}
            onFocus={() => setFocused(index)} onClick={() => flagMode ? toggleFlag(index) : reveal(index)}
            onContextMenu={(event) => { event.preventDefault(); toggleFlag(index) }}
            onKeyDown={(event) => {
              if (event.key.toLowerCase() === 'f') {
                event.preventDefault()
                toggleFlag(index)
                return
              }
              const row = Math.floor(index / SIZE)
              const column = index % SIZE
              let next = index
              if (event.key === 'ArrowUp' && row > 0) next -= SIZE
              if (event.key === 'ArrowDown' && row < SIZE - 1) next += SIZE
              if (event.key === 'ArrowLeft' && column > 0) next--
              if (event.key === 'ArrowRight' && column < SIZE - 1) next++
              if (event.key.startsWith('Arrow')) event.preventDefault()
              if (next !== index) cells.current[next]?.focus()
            }}>{symbol}</button>
        })}
      </div>
      <div className="mine-mode" role="group" aria-label="Minefield action">
        <button className="retro-button" type="button" aria-pressed={!flagMode} onClick={() => setFlagMode(false)}>Reveal</button>
        <button className="retro-button" type="button" aria-pressed={flagMode} onClick={() => setFlagMode(true)}>Flag mode</button>
      </div>
      <div className="arcade-status" role="status" data-phase={field.phase}>{status}</div>
    </div>
    <p className="arcade-help">Right-click or press F to flag a square.</p>
  </div>
}
