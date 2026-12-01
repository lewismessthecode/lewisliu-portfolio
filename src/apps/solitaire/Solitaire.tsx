import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import { CARD_BACKS, CardView, type CardBack } from './Card'
import Celebration from './Celebration'
import {
  autoFoundation,
  autoPlayAll,
  canAutoFinish,
  deal,
  drawStock,
  isWon,
  move,
  pickUp,
  timeBonus,
  type Card,
  type Game,
  type PileRef,
  type Scoring,
} from './game'
import './solitaire.css'

interface Prefs {
  draw: 1 | 3
  scoring: Scoring
  timed: boolean
  back: CardBack
}
const PREFS_KEY = 'l98.solitaire'
const DEFAULT_PREFS: Prefs = { draw: 1, scoring: 'standard', timed: true, back: 'lewis' }

interface Drag {
  from: PileRef
  index?: number
  cards: Card[]
  startX: number
  startY: number
  offX: number
  offY: number
  x: number
  y: number
  moved: boolean
  pointerType: string
}

const pileKey = (p: PileRef) => ('index' in p ? `${p.kind}-${p.index}` : p.kind)
function parsePile(key: string): PileRef | null {
  const [kind, index] = key.split('-')
  if (kind === 'stock' || kind === 'waste') return { kind }
  if (kind === 'foundation' || kind === 'tableau') return { kind, index: Number(index) }
  return null
}

export default function Solitaire({ win, active }: AppProps) {
  const os = useOs()
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS)
  const [game, setGame] = useState<Game>(() => deal(1997, 1, 'standard'))
  const [time, setTime] = useState(0)
  const [started, setStarted] = useState(false)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [dialog, setDialog] = useState<'none' | 'options' | 'deck'>('none')
  const [celebrate, setCelebrate] = useState(false)
  const history = useRef<Game[]>([])
  const felt = useRef<HTMLDivElement>(null)
  const won = isWon(game)

  const newGame = useCallback((p: Prefs = prefs) => {
    history.current = []
    setGame(deal(Date.now() % 2147483647, p.draw, p.scoring))
    setTime(0)
    setStarted(false)
    setCelebrate(false)
  }, [prefs])

  useEffect(() => {
    let saved = DEFAULT_PREFS
    try {
      saved = { ...DEFAULT_PREFS, ...(JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<Prefs>) }
    } catch {
      /* defaults */
    }
    setPrefs(saved)
    newGame(saved)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const savePrefs = (p: Prefs) => {
    setPrefs(p)
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(p))
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    if (!started || won || !prefs.timed || !active) return
    const id = window.setInterval(() => setTime((t) => t + 1), 1000)
    return () => window.clearInterval(id)
  }, [started, won, prefs.timed, active])

  const commit = (next: Game | null) => {
    if (!next) return false
    history.current.push(game)
    if (history.current.length > 200) history.current.shift()
    setStarted(true)
    // Vegas/standard: the classic -2 points every 10 seconds is applied on win only, keeping it simple.
    setGame(next)
    if (isWon(next)) {
      os.sound('tada')
      setCelebrate(true)
    }
    return true
  }

  const undo = () => {
    const prev = history.current.pop()
    if (prev) setGame(prev)
  }

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault()
        newGame()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        undo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // ─── Pointer drag & drop ───

  const onCardDown = (event: RPointerEvent<HTMLElement>, from: PileRef, index?: number) => {
    if (event.button !== 0) return
    event.stopPropagation()
    const cards = pickUp(game, from, index)
    if (!cards) return
    const rect = event.currentTarget.getBoundingClientRect()
    // Pointer capture starts only once the card actually moves (capturing now would swallow dblclick).
    setDrag({ from, index, cards, startX: event.clientX, startY: event.clientY, offX: event.clientX - rect.left, offY: event.clientY - rect.top, x: rect.left, y: rect.top, moved: false, pointerType: event.pointerType })
  }

  const onMove = (event: RPointerEvent<HTMLDivElement>) => {
    if (!drag) return
    const moved = drag.moved || Math.abs(event.clientX - drag.startX) + Math.abs(event.clientY - drag.startY) > 4
    if (moved && !drag.moved) felt.current?.setPointerCapture(event.pointerId)
    setDrag({ ...drag, moved, x: event.clientX - drag.offX, y: event.clientY - drag.offY })
  }

  const dropTarget = (d: Drag): PileRef | null => {
    const root = felt.current
    const first = root?.querySelector<HTMLElement>('.sol-card')
    if (!root || !first) return null
    const w = first.offsetWidth
    const h = first.offsetHeight
    let best: { ref: PileRef; area: number } | null = null
    for (const el of root.querySelectorAll<HTMLElement>('[data-pile]')) {
      const ref = parsePile(el.dataset.pile ?? '')
      if (!ref || ref.kind === 'stock' || ref.kind === 'waste') continue
      // Drop zone = the pile's top card (or the empty slot).
      const r = (el.lastElementChild as HTMLElement | null)?.classList.contains('sol-card') ? (el.lastElementChild as HTMLElement).getBoundingClientRect() : el.getBoundingClientRect()
      const ix = Math.max(0, Math.min(d.x + w, r.right) - Math.max(d.x, r.left))
      const iy = Math.max(0, Math.min(d.y + h, r.top + h) - Math.max(d.y, r.top))
      const area = ix * iy
      if (area > 0 && (!best || area > best.area)) best = { ref, area }
    }
    return best?.ref ?? null
  }

  const tryAnywhere = (from: PileRef, index?: number): Game | null => {
    const home = autoFoundation(game, from, index)
    if (home && (from.kind !== 'tableau' || index === undefined || index === game.tableau[from.index].length - 1)) return home
    for (let t = 0; t < 7; t++) {
      if (from.kind === 'tableau' && from.index === t) continue
      const next = move(game, from, { kind: 'tableau', index: t }, index)
      if (next) return next
    }
    return null
  }

  const onUp = () => {
    const d = drag
    setDrag(null)
    if (!d) return
    if (!d.moved) {
      // Tap on touch = smart move (double-click on mouse is handled by onDoubleClick).
      if (d.pointerType !== 'mouse') commit(tryAnywhere(d.from, d.index))
      return
    }
    const target = dropTarget(d)
    if (target) commit(move(game, d.from, target, d.index))
  }

  const onStock = () => {
    const next = drawStock(game)
    if (next) commit(next)
  }

  const finish = () => commit(autoPlayAll(game))

  // ─── Rendering ───

  const isDragged = (from: PileRef, idx: number) => {
    if (!drag?.moved) return false
    if (pileKey(drag.from) !== pileKey(from)) return false
    if (from.kind === 'tableau') return idx >= (drag.index ?? 0)
    return idx === (from.kind === 'waste' ? game.waste.length - 1 : game.foundations[(from as { index: number }).index].length - 1)
  }

  const wasteShown = useMemo(() => game.waste.slice(-(game.draw === 3 ? 3 : 1)), [game.waste, game.draw])
  const finalScore = won && prefs.scoring === 'standard' && prefs.timed ? game.score + timeBonus(time) : game.score

  return (
    <div className="solitaire">
      <MenuBar
        menus={[
          {
            label: '&Game',
            items: [
              { label: '&Deal', shortcut: 'F2', onSelect: () => newGame() },
              'sep',
              { label: '&Undo', shortcut: 'Ctrl+Z', disabled: !history.current.length, onSelect: undo },
              { label: 'De&ck...', onSelect: () => setDialog('deck') },
              { label: '&Options...', onSelect: () => setDialog('options') },
              'sep',
              { label: 'E&xit', onSelect: () => os.wm.close(win.id) },
            ],
          },
          {
            label: '&Help',
            items: [
              {
                label: '&How to Play',
                onSelect: () =>
                  void os.msgBox({
                    title: 'Solitaire',
                    icon: 'info',
                    text: 'Build the four foundations up by suit from Ace to King.\nOn the table, build down in alternating colours; only Kings go on empty columns.\n\nDrag cards to move them. Double-click (or tap) a card to send it home.\nClick the deck to turn cards. F2 deals again, Ctrl+Z undoes.',
                  }),
              },
              { label: '&About Solitaire', onSelect: () => void os.msgBox({ title: 'About Solitaire', icon: 'info', text: 'Solitaire for Lewis 2000\nKlondike rules, original card art.' }) },
            ],
          },
        ]}
      />
      <div
        className={`sol-felt${drag?.moved ? ' is-dragging' : ''}`}
        ref={felt}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => setDrag(null)}
        onContextMenu={(e) => {
          e.preventDefault()
          finish()
        }}
      >
        <div className="sol-row">
          <div className="sol-slot sol-stock" data-pile="stock" onClick={onStock} role="button" aria-label={`Deck, ${game.stock.length} cards`}>
            {game.stock.length ? (
              <div className="sol-card">
                <CardView card={game.stock[game.stock.length - 1]} back={prefs.back} />
              </div>
            ) : (
              <div className={`sol-recycle${game.waste.length && game.passes < (prefs.scoring === 'vegas' ? (prefs.draw === 1 ? 0 : 2) : Infinity) ? '' : ' is-done'}`} />
            )}
          </div>
          <div className={`sol-slot sol-waste draw-${game.draw}`} data-pile="waste">
            {wasteShown.map((card, i) => {
              const top = i === wasteShown.length - 1
              return (
                <div
                  key={card.id}
                  className="sol-card"
                  style={{ left: `calc(var(--fan-x) * ${i})`, visibility: top && isDragged({ kind: 'waste' }, game.waste.length - 1) ? 'hidden' : undefined }}
                  onPointerDown={top ? (e) => onCardDown(e, { kind: 'waste' }) : undefined}
                  onDoubleClick={top ? () => commit(autoFoundation(game, { kind: 'waste' })) : undefined}
                >
                  <CardView card={card} back={prefs.back} />
                </div>
              )
            })}
          </div>
          <div className="sol-gap" />
          {game.foundations.map((pile, f) => (
            <div key={f} className="sol-slot sol-foundation" data-pile={`foundation-${f}`}>
              {pile.slice(-2).map((card, i, arr) => (
                <div
                  key={card.id}
                  className="sol-card"
                  style={{ visibility: i === arr.length - 1 && isDragged({ kind: 'foundation', index: f }, pile.length - 1) ? 'hidden' : undefined }}
                  onPointerDown={i === arr.length - 1 ? (e) => onCardDown(e, { kind: 'foundation', index: f }) : undefined}
                >
                  <CardView card={card} back={prefs.back} />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="sol-row sol-tableau">
          {game.tableau.map((pile, t) => {
            let offset = 0
            return (
              <div key={t} className="sol-slot sol-column" data-pile={`tableau-${t}`}>
                {pile.map((card, i) => {
                  const top = offset
                  offset += card.up ? 1 : 0.32
                  return (
                    <div
                      key={card.id}
                      className="sol-card"
                      style={{ top: `calc(var(--fan-y) * ${top})`, visibility: isDragged({ kind: 'tableau', index: t }, i) ? 'hidden' : undefined }}
                      onPointerDown={card.up ? (e) => onCardDown(e, { kind: 'tableau', index: t }, i) : undefined}
                      onDoubleClick={card.up && i === pile.length - 1 ? () => commit(autoFoundation(game, { kind: 'tableau', index: t }, i)) : undefined}
                    >
                      <CardView card={card} back={prefs.back} />
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
        {drag?.moved && (
          <div className="sol-drag" style={{ left: drag.x, top: drag.y }}>
            {drag.cards.map((card, i) => (
              <div key={card.id} className="sol-card" style={{ top: `calc(var(--fan-y) * ${i})` }}>
                <CardView card={card} back={prefs.back} />
              </div>
            ))}
          </div>
        )}
        {canAutoFinish(game) && (
          <button type="button" className="btn sol-finish" onClick={finish}>
            Finish
          </button>
        )}
        {celebrate && <Celebration onDone={() => setCelebrate(false)} />}
        {won && !celebrate && (
          <div className="sol-won window is-active">
            <div className="title-bar">
              <span className="title-bar-text">Solitaire</span>
            </div>
            <div className="dlg">
              <p>
                You won! Score: <b>{finalScore}</b>
                {prefs.timed && <> · Time: {time}s</>}
              </p>
              <div className="dlg-actions center">
                <button type="button" className="btn default" onClick={() => newGame()}>
                  Deal Again
                </button>
              </div>
            </div>
          </div>
        )}
        {dialog === 'options' && <OptionsDialog prefs={prefs} onClose={() => setDialog('none')} onSave={(p) => { const redeal = p.draw !== prefs.draw || p.scoring !== prefs.scoring; savePrefs(p); setDialog('none'); if (redeal) newGame(p) }} />}
        {dialog === 'deck' && <DeckDialog value={prefs.back} onClose={() => setDialog('none')} onSave={(back) => { savePrefs({ ...prefs, back }); setDialog('none') }} />}
      </div>
      <div className="status-bar">
        <span />
        {prefs.scoring !== 'none' && <span style={{ width: 110 }}>Score: {prefs.scoring === 'vegas' ? `$${game.score}` : finalScore}</span>}
        {prefs.timed && <span style={{ width: 90 }}>Time: {time}</span>}
      </div>
    </div>
  )
}

function OptionsDialog({ prefs, onClose, onSave }: { readonly prefs: Prefs; readonly onClose: () => void; readonly onSave: (p: Prefs) => void }) {
  const [draft, setDraft] = useState(prefs)
  return (
    <div className="sol-modal">
      <div className="window is-active sol-dialog" role="dialog" aria-label="Options">
        <div className="title-bar">
          <span className="title-bar-text">Options</span>
          <div className="title-bar-controls">
            <button type="button" className="cap-btn cap-close" aria-label="Close" onClick={onClose} />
          </div>
        </div>
        <div className="dlg">
          <div className="dlg-row" style={{ alignItems: 'stretch' }}>
            <fieldset style={{ flex: 1 }}>
              <legend>Draw</legend>
              {([1, 3] as const).map((n) => (
                <label key={n} className="radio" style={{ display: 'flex' }}>
                  <input type="radio" checked={draft.draw === n} onChange={() => setDraft({ ...draft, draw: n })} />
                  <span>Draw {n === 1 ? 'one' : 'three'}</span>
                </label>
              ))}
            </fieldset>
            <fieldset style={{ flex: 1 }}>
              <legend>Scoring</legend>
              {(['standard', 'vegas', 'none'] as const).map((s) => (
                <label key={s} className="radio" style={{ display: 'flex' }}>
                  <input type="radio" checked={draft.scoring === s} onChange={() => setDraft({ ...draft, scoring: s })} />
                  <span>{s[0].toUpperCase() + s.slice(1)}</span>
                </label>
              ))}
            </fieldset>
          </div>
          <label className="check">
            <input type="checkbox" checked={draft.timed} onChange={(e) => setDraft({ ...draft, timed: e.target.checked })} />
            <span>Timed game</span>
          </label>
          <div className="dlg-actions">
            <button type="button" className="btn default" onClick={() => onSave(draft)}>
              OK
            </button>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function DeckDialog({ value, onClose, onSave }: { readonly value: CardBack; readonly onClose: () => void; readonly onSave: (b: CardBack) => void }) {
  const [pick, setPick] = useState(value)
  return (
    <div className="sol-modal">
      <div className="window is-active sol-dialog" role="dialog" aria-label="Select Card Back">
        <div className="title-bar">
          <span className="title-bar-text">Select Card Back</span>
          <div className="title-bar-controls">
            <button type="button" className="cap-btn cap-close" aria-label="Close" onClick={onClose} />
          </div>
        </div>
        <div className="dlg">
          <div className="sol-backs">
            {CARD_BACKS.map((b) => (
              <button key={b.id} type="button" className={`sol-back-pick${pick === b.id ? ' is-on' : ''}`} title={b.label} onClick={() => setPick(b.id)} onDoubleClick={() => onSave(b.id)}>
                <CardView card={{ id: 'x', suit: 'S', rank: 1, up: false }} back={b.id} />
              </button>
            ))}
          </div>
          <div className="dlg-actions">
            <button type="button" className="btn default" onClick={() => onSave(pick)}>
              OK
            </button>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
