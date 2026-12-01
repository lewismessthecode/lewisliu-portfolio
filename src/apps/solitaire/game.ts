/** Klondike solitaire rules — pure and deterministic (seeded deal), no DOM. */

export type Suit = 'S' | 'H' | 'D' | 'C'
export const SUITS: readonly Suit[] = ['S', 'H', 'D', 'C']

export interface Card {
  readonly id: string
  readonly suit: Suit
  /** 1 = Ace … 13 = King */
  readonly rank: number
  readonly up: boolean
}

export type Scoring = 'standard' | 'vegas' | 'none'
export type PileRef =
  | { readonly kind: 'stock' }
  | { readonly kind: 'waste' }
  | { readonly kind: 'foundation'; readonly index: number }
  | { readonly kind: 'tableau'; readonly index: number }

export interface Game {
  readonly stock: readonly Card[]
  readonly waste: readonly Card[]
  readonly foundations: readonly (readonly Card[])[]
  readonly tableau: readonly (readonly Card[])[]
  readonly draw: 1 | 3
  readonly scoring: Scoring
  readonly score: number
  readonly moves: number
  /** Number of times the waste has been recycled into the stock. */
  readonly passes: number
}

export const isRed = (suit: Suit) => suit === 'H' || suit === 'D'

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function deal(seed: number, draw: 1 | 3 = 1, scoring: Scoring = 'standard'): Game {
  const rand = rng(seed)
  const deck: Card[] = []
  for (const suit of SUITS) for (let rank = 1; rank <= 13; rank++) deck.push({ id: `${suit}${rank}`, suit, rank, up: false })
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const tableau: Card[][] = []
  for (let col = 0; col < 7; col++) {
    const pile = deck.splice(0, col + 1).map((c, i) => ({ ...c, up: i === col }))
    tableau.push(pile)
  }
  return {
    stock: deck,
    waste: [],
    foundations: [[], [], [], []],
    tableau,
    draw,
    scoring,
    score: scoring === 'vegas' ? -52 : 0,
    moves: 0,
    passes: 0,
  }
}

const last = <T,>(a: readonly T[]): T | undefined => a[a.length - 1]

/** Max recycles of the waste: unlimited in standard scoring, 1 (draw 1) or 3 (draw 3) in Vegas. */
export function maxPasses(g: Game): number {
  return g.scoring === 'vegas' ? (g.draw === 1 ? 0 : 2) : Infinity
}

export function drawStock(g: Game): Game | null {
  if (g.stock.length) {
    const n = Math.min(g.draw, g.stock.length)
    const taken = g.stock.slice(-n).reverse().map((c) => ({ ...c, up: true }))
    return { ...g, stock: g.stock.slice(0, -n), waste: [...g.waste, ...taken], moves: g.moves + 1 }
  }
  if (!g.waste.length || g.passes >= maxPasses(g)) return null
  // Standard scoring: recycling costs 100 in draw-one, and 20 after the third pass in draw-three.
  const penalty = g.draw === 1 ? -100 : g.passes >= 2 ? -20 : 0
  return {
    ...g,
    stock: [...g.waste].reverse().map((c) => ({ ...c, up: false })),
    waste: [],
    passes: g.passes + 1,
    score: g.scoring === 'standard' ? Math.max(0, g.score + penalty) : g.score,
    moves: g.moves + 1,
  }
}

export function canPlaceOnFoundation(card: Card, pile: readonly Card[]): boolean {
  const top = last(pile)
  return top ? top.suit === card.suit && card.rank === top.rank + 1 : card.rank === 1
}

export function canPlaceOnTableau(card: Card, pile: readonly Card[]): boolean {
  const top = last(pile)
  if (!top) return card.rank === 13
  return top.up && isRed(top.suit) !== isRed(card.suit) && card.rank === top.rank - 1
}

/** Cards that would be picked up from `from` at `index` (tableau runs), or null if not movable. */
export function pickUp(g: Game, from: PileRef, index?: number): Card[] | null {
  if (from.kind === 'waste') return g.waste.length ? [g.waste[g.waste.length - 1]] : null
  if (from.kind === 'foundation') {
    const top = last(g.foundations[from.index])
    return top ? [top] : null
  }
  if (from.kind === 'tableau') {
    const pile = g.tableau[from.index]
    const i = index ?? pile.length - 1
    if (i < 0 || i >= pile.length || !pile[i].up) return null
    return pile.slice(i)
  }
  return null
}

function addScore(g: Game, standard: number, vegas = 0): number {
  if (g.scoring === 'standard') return Math.max(0, g.score + standard)
  if (g.scoring === 'vegas') return g.score + vegas
  return 0
}

/** Move cards; returns the new game or null when illegal. Flips newly exposed tableau cards. */
export function move(g: Game, from: PileRef, to: PileRef, index?: number): Game | null {
  if (to.kind === 'stock' || to.kind === 'waste') return null
  if (from.kind === to.kind && 'index' in from && 'index' in to && from.index === to.index) return null
  const cards = pickUp(g, from, index)
  if (!cards) return null
  const first = cards[0]
  if (to.kind === 'foundation') {
    if (cards.length !== 1 || !canPlaceOnFoundation(first, g.foundations[to.index])) return null
  } else if (!canPlaceOnTableau(first, g.tableau[to.index])) return null

  const next: { -readonly [K in keyof Game]: Game[K] } = {
    ...g,
    waste: [...g.waste],
    foundations: g.foundations.map((p) => [...p]),
    tableau: g.tableau.map((p) => [...p]),
    moves: g.moves + 1,
  }
  // Remove from the source.
  if (from.kind === 'waste') (next.waste as Card[]).pop()
  else if (from.kind === 'foundation') (next.foundations[from.index] as Card[]).pop()
  else if (from.kind === 'tableau') (next.tableau[from.index] as Card[]).splice(index ?? next.tableau[from.index].length - 1)
  // Place.
  if (to.kind === 'foundation') (next.foundations[to.index] as Card[]).push(first)
  else (next.tableau[to.index] as Card[]).push(...cards)

  // Scoring (classic Klondike values).
  let score = g.score
  const tmp = { ...g, score }
  if (to.kind === 'foundation' && from.kind !== 'foundation') score = addScore(tmp, 10, 5)
  else if (from.kind === 'waste' && to.kind === 'tableau') score = addScore(tmp, 5)
  else if (from.kind === 'foundation' && to.kind === 'tableau') score = addScore(tmp, -15, -5)
  // Turn over the newly exposed card.
  if (from.kind === 'tableau') {
    const pile = next.tableau[from.index] as Card[]
    const top = pile[pile.length - 1]
    if (top && !top.up) {
      pile[pile.length - 1] = { ...top, up: true }
      score = addScore({ ...g, score }, 5)
    }
  }
  next.score = score
  return next
}

/** Where a card could go automatically (double-click): a foundation. */
export function autoFoundation(g: Game, from: PileRef, index?: number): Game | null {
  for (let f = 0; f < 4; f++) {
    const result = move(g, from, { kind: 'foundation', index: f }, index)
    if (result) return result
  }
  return null
}

/** Move every playable card to the foundations (right-click / end-game finish). */
export function autoPlayAll(g: Game): Game {
  let current = g
  for (let guard = 0; guard < 60; guard++) {
    let progressed = false
    const sources: PileRef[] = [{ kind: 'waste' }, ...Array.from({ length: 7 }, (_, index) => ({ kind: 'tableau' as const, index }))]
    for (const src of sources) {
      const next = autoFoundation(current, src)
      if (next) {
        current = next
        progressed = true
      }
    }
    if (!progressed) break
  }
  return current
}

export function isWon(g: Game): boolean {
  return g.foundations.every((p) => p.length === 13)
}

/** All remaining cards are face up and the stock/waste are empty: the game can finish itself. */
export function canAutoFinish(g: Game): boolean {
  return !g.stock.length && !g.waste.length && g.tableau.every((p) => p.every((c) => c.up)) && !isWon(g)
}

/** Time bonus awarded on a timed standard win (classic formula, capped). */
export function timeBonus(seconds: number): number {
  return seconds < 30 ? 0 : Math.round(700000 / seconds)
}
