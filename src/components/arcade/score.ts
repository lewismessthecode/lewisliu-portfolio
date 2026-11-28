const BEST_SCORE_KEY = 'desktop-best-snake'

export function loadBest(key = BEST_SCORE_KEY): number {
  try {
    const score = Number(localStorage.getItem(key))
    return Number.isSafeInteger(score) && score > 0 ? score : 0
  } catch {
    return 0
  }
}

export function saveBest(points: number, key = BEST_SCORE_KEY): void {
  try {
    if (points > loadBest(key)) localStorage.setItem(key, String(points))
  } catch {
    // Scores remain available in the current game when storage is blocked.
  }
}
