/** Persisted best scores / times per game and variant. */
const key = (game: string, variant: string) => `l98.best.${game}.${variant}`

export function loadBest(game: string, variant = 'default'): number | null {
  try {
    const raw = localStorage.getItem(key(game, variant))
    const value = raw === null ? NaN : Number(raw)
    return Number.isFinite(value) ? value : null
  } catch {
    return null
  }
}

export function saveBest(game: string, variant: string, value: number): void {
  try {
    localStorage.setItem(key(game, variant), String(value))
  } catch {
    /* storage blocked */
  }
}

/** Save if higher than the stored best; returns true when it is a new record. */
export function saveHigh(game: string, value: number, variant = 'default'): boolean {
  const best = loadBest(game, variant)
  if (best !== null && value <= best) return false
  saveBest(game, variant, value)
  return true
}
