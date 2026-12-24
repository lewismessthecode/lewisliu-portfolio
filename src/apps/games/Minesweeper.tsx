import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Painter } from '../../os/icons/painter'
import { useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import { loadBest, saveBest } from './scores'
import './games.css'

type Level = 'beginner' | 'intermediate' | 'expert'
const LEVELS: Record<Level, { w: number; h: number; mines: number }> = {
  beginner: { w: 9, h: 9, mines: 10 },
  intermediate: { w: 16, h: 16, mines: 40 },
  expert: { w: 30, h: 16, mines: 99 },
}

interface Cell {
  mine: boolean
  open: boolean
  mark: 0 | 1 | 2 // none, flag, question
  n: number
  boom?: boolean
}

type Face = 'smile' | 'ooh' | 'dead' | 'cool'

function face(kind: Face): string {
  const p = new Painter(32)
  p.circle(16, 16, 13, { fill: 'y', outline: 'k' })
  if (kind === 'dead') {
    for (const cx of [11, 21]) {
      p.line(cx - 3, 9, cx + 3, 15, 'k')
      p.line(cx + 3, 9, cx - 3, 15, 'k')
    }
    p.rect(11, 21, 10, 2, 'k')
    p.rect(9, 23, 2, 2, 'k')
    p.rect(21, 23, 2, 2, 'k')
  } else if (kind === 'cool') {
    p.rect(5, 10, 22, 2, 'k')
    p.rect(7, 10, 8, 6, 'k')
    p.rect(17, 10, 8, 6, 'k')
    p.rect(11, 22, 10, 2, 'k')
    p.rect(9, 20, 2, 2, 'k')
    p.rect(21, 20, 2, 2, 'k')
  } else {
    p.rect(10, 11, 3, 3, 'k')
    p.rect(19, 11, 3, 3, 'k')
    if (kind === 'ooh') p.circle(16, 22, 3, { fill: 'y', outline: 'k' })
    else {
      p.rect(11, 22, 10, 2, 'k')
      p.rect(9, 20, 2, 2, 'k')
      p.rect(21, 20, 2, 2, 'k')
    }
  }
  return p.toDataUri()
}

/** Seven-segment LED digits, red on black, as on the original counters. */
const SEGMENTS: Record<string, string> = {
  '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g',
}
export function Led({ value, digits = 3 }: { readonly value: number; readonly digits?: number }) {
  const text = value < 0 ? `-${String(Math.min(99, -value)).padStart(digits - 1, '0')}` : String(Math.min(999, value)).padStart(digits, '0')
  const seg = (on: boolean, d: string, key: string) => <path key={key} d={d} fill={on ? '#ff0000' : '#800000'} />
  return (
    <span className="led" aria-label={String(value)}>
      {[...text].map((ch, i) => {
        const s = SEGMENTS[ch] ?? ''
        return (
          <svg key={i} width={13} height={23} viewBox="0 0 13 23" shapeRendering="crispEdges">
            {seg(s.includes('a'), 'M2 1h9l-1 1h-1l-1 1H4L3 2H2z', 'a')}
            {seg(s.includes('b'), 'M11 2h1v9h-1l-1-1V4l1-1z', 'b')}
            {seg(s.includes('c'), 'M11 12h1v9h-1l-1-1v-6l1-1z', 'c')}
            {seg(s.includes('d'), 'M4 20h5l1 1h1l1 1H2l1-1h1z', 'd')}
            {seg(s.includes('e'), 'M1 12h1l1 1v6l-1 1H1z', 'e')}
            {seg(s.includes('f'), 'M1 2h1l1 1v7l-1 1H1z', 'f')}
            {seg(s.includes('g'), 'M3 11h7l1 0.5-1 0.5H3l-1-0.5z', 'g')}
          </svg>
        )
      })}
    </span>
  )
}

const NUM_COLORS = ['', '#0000ff', '#008000', '#ff0000', '#000080', '#800000', '#008080', '#000000', '#808080']

function build(level: Level): Cell[] {
  const { w, h } = LEVELS[level]
  return Array.from({ length: w * h }, () => ({ mine: false, open: false, mark: 0 as const, n: 0 }))
}

function plant(cells: Cell[], level: Level, safe: number): Cell[] {
  const { w, h, mines } = LEVELS[level]
  const next = cells.map((c) => ({ ...c }))
  const sx = safe % w
  const sy = Math.floor(safe / w)
  let placed = 0
  while (placed < mines) {
    const i = Math.floor(Math.random() * next.length)
    const x = i % w
    const y = Math.floor(i / w)
    if (next[i].mine || (Math.abs(x - sx) <= 1 && Math.abs(y - sy) <= 1)) continue
    next[i].mine = true
    placed++
  }
  for (let i = 0; i < next.length; i++) next[i].n = neighbours(i, w, h).filter((j) => next[j].mine).length
  return next
}

function neighbours(i: number, w: number, h: number): number[] {
  const x = i % w
  const y = Math.floor(i / w)
  const out: number[] = []
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue
      const nx = x + dx
      const ny = y + dy
      if (nx >= 0 && ny >= 0 && nx < w && ny < h) out.push(ny * w + nx)
    }
  return out
}

export default function Minesweeper({ active }: AppProps) {
  const os = useOs()
  const [level, setLevel] = useState<Level>('beginner')
  const [cells, setCells] = useState<Cell[]>(() => build('beginner'))
  const [state, setState] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready')
  const [time, setTime] = useState(0)
  const [cursorCell, setCursorCell] = useState(0)
  const [pressing, setPressing] = useState(false)
  const [marks, setMarks] = useState(true)
  const longPress = useRef<number>(0)
  const longFired = useRef(false)
  const faces = useMemo(() => ({ smile: face('smile'), ooh: face('ooh'), dead: face('dead'), cool: face('cool') }), [])
  const { w, h, mines } = LEVELS[level]

  const reset = useCallback((next: Level = level) => {
    setLevel(next)
    setCells(build(next))
    setState('ready')
    setTime(0)
  }, [level])

  useEffect(() => {
    if (state !== 'playing') return
    const id = window.setInterval(() => setTime((t) => Math.min(999, t + 1)), 1000)
    return () => window.clearInterval(id)
  }, [state])

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => e.key === 'F2' && reset()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, reset])

  const finish = (next: Cell[], won: boolean) => {
    setState(won ? 'won' : 'lost')
    if (won) {
      os.sound('tada')
      const best = loadBest('minesweeper', level)
      if (best === null || time < best) {
        saveBest('minesweeper', level, time)
        void os.msgBox({ title: 'Minesweeper', icon: 'info', text: `You have the fastest time for ${level} level.\n\n${time} seconds.` })
      }
      setCells(next.map((c) => (c.mine ? { ...c, mark: 1 } : c)))
    } else {
      os.sound('error')
      setCells(next.map((c) => (c.mine && c.mark !== 1 ? { ...c, open: true } : c)))
    }
  }

  const reveal = (index: number) => {
    if (state === 'won' || state === 'lost') return
    let grid = cells
    if (state === 'ready') {
      grid = plant(cells, level, index)
      setState('playing')
    }
    const next = grid.map((c) => ({ ...c }))
    const open = (start: number[]): boolean => {
      const stack = [...start]
      while (stack.length) {
        const i = stack.pop()!
        const c = next[i]
        if (c.open || c.mark === 1) continue
        c.open = true
        if (c.mine) {
          c.boom = true
          return false
        }
        if (c.n === 0) stack.push(...neighbours(i, w, h))
      }
      return true
    }
    const target = next[index]
    let ok: boolean
    if (target.open && target.n > 0) {
      // Chord: open all neighbours if flags match the number.
      const around = neighbours(index, w, h)
      if (around.filter((j) => next[j].mark === 1).length !== target.n) return
      ok = open(around.filter((j) => !next[j].open && next[j].mark !== 1))
    } else {
      if (target.mark === 1) return
      ok = open([index])
    }
    if (!ok) return finish(next, false)
    if (next.every((c) => c.mine || c.open)) return finish(next, true)
    setCells(next)
  }

  const mark = (index: number) => {
    if (state === 'won' || state === 'lost' || cells[index].open) return
    setCells((prev) => prev.map((c, i) => (i === index ? { ...c, mark: ((c.mark + 1) % (marks ? 3 : 2)) as 0 | 1 | 2 } : c)))
  }

  const flags = cells.filter((c) => c.mark === 1).length
  const faceKind: Face = state === 'lost' ? 'dead' : state === 'won' ? 'cool' : pressing ? 'ooh' : 'smile'

  return (
    <div className="mines">
      <MenuBar
        menus={[
          {
            label: '&Game',
            items: [
              { label: '&New', shortcut: 'F2', onSelect: () => reset() },
              'sep',
              { label: '&Beginner', checked: level === 'beginner', onSelect: () => reset('beginner') },
              { label: '&Intermediate', checked: level === 'intermediate', onSelect: () => reset('intermediate') },
              { label: '&Expert', checked: level === 'expert', onSelect: () => reset('expert') },
              'sep',
              { label: '&Marks (?)', checked: marks, onSelect: () => setMarks(!marks) },
              'sep',
              {
                label: 'Best &Times...',
                onSelect: () =>
                  void os.msgBox({
                    title: 'Fastest Mine Sweepers',
                    icon: 'info',
                    text: (Object.keys(LEVELS) as Level[]).map((l) => `${l[0].toUpperCase()}${l.slice(1)}:\t${loadBest('minesweeper', l) ?? 999} seconds`).join('\n'),
                  }),
              },
              'sep',
              { label: 'E&xit', onSelect: () => os.wm.closeApp('minesweeper') },
            ],
          },
          { label: '&Help', items: [{ label: '&About Minesweeper...', onSelect: () => void os.msgBox({ title: 'About Minesweeper', icon: 'info', text: 'Minesweeper for Lewis 2000\n\nLeft-click to dig, right-click (or long-press) to flag.\nClick a number to chord.\nArrow keys move, Enter digs, and F flags.' }) }] },
        ]}
      />
      <div className="mines-frame">
        <div className="mines-head">
          <Led value={mines - flags} />
          <button type="button" className="mines-face" aria-label="New game" onClick={() => reset()}>
            <img src={faces[faceKind]} width={17} height={17} alt="" />
          </button>
          <Led value={time} />
        </div>
        <div
          className="mines-grid"
          style={{ gridTemplateColumns: `repeat(${w}, 16px)` }}
          onPointerDown={(e) => e.button === 0 && state !== 'won' && state !== 'lost' && setPressing(true)}
          onPointerUp={() => setPressing(false)}
          onPointerLeave={() => setPressing(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          {cells.map((c, i) => (
            <button
              key={i}
              type="button"
              className={`mine-cell${c.open ? ' is-open' : ''}${c.boom ? ' is-boom' : ''}${state === 'lost' && c.mark === 1 && !c.mine ? ' is-wrong' : ''}`}
              style={c.open && c.n && !c.mine ? { color: NUM_COLORS[c.n] } : undefined}
              data-cell={i}
              tabIndex={i === (cursorCell < cells.length ? cursorCell : 0) ? 0 : -1}
              onFocus={() => setCursorCell(i)}
              onKeyDown={e => {
                if (e.key.toLowerCase() === 'f') {e.preventDefault();mark(i);return}
                const x = i % w
                const next = e.key === 'ArrowLeft' && x > 0 ? i - 1 : e.key === 'ArrowRight' && x < w - 1 ? i + 1 : e.key === 'ArrowUp' && i >= w ? i - w : e.key === 'ArrowDown' && i + w < cells.length ? i + w : i
                if (e.key.startsWith('Arrow')) {e.preventDefault();e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-cell="${next}"]`)?.focus()}
              }}
              aria-label={c.open ? (c.mine ? 'mine' : String(c.n || 'empty')) : c.mark === 1 ? 'flag' : 'hidden'}
              onClick={() => {
                if (longFired.current) {
                  longFired.current = false
                  return
                }
                reveal(i)
              }}
              onAuxClick={(e) => e.button === 1 && reveal(i)}
              onContextMenu={(e) => {
                e.preventDefault()
                mark(i)
              }}
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse') return
                longFired.current = false
                longPress.current = window.setTimeout(() => {
                  longFired.current = true
                  mark(i)
                }, 420)
              }}
              onPointerUp={() => window.clearTimeout(longPress.current)}
              onPointerCancel={() => window.clearTimeout(longPress.current)}
            >
              {c.open ? (c.mine ? <i className="mine-dot" /> : c.n || '') : c.mark === 1 ? <i className="mine-flag" /> : c.mark === 2 ? '?' : ''}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
