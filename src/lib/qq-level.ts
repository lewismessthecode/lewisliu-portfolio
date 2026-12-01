/** QQ level system (2008): one star = 1 level, one moon = 4, one sun = 16, one crown = 64.
 *  Active days for level L are L × (L + 4), so L = floor(sqrt(days + 4)) − 2. */
export type LevelIcon = 'star' | 'moon' | 'sun' | 'king'

export function levelForDays(days: number): number {
  if (!Number.isFinite(days) || days < 5) return 0
  return Math.floor(Math.sqrt(days + 4)) - 2
}

/** Active days needed to reach a level (inverse of levelForDays). */
export function daysForLevel(level: number): number {
  return Math.max(0, level * (level + 4))
}

/** Icons for a level, highest first, e.g. 19 → sun, star, star, star. */
export function iconsForLevel(level: number): LevelIcon[] {
  const icons: LevelIcon[] = []
  const l = Math.max(0, Math.floor(level))
  for (let i = 0; i < Math.floor(l / 64); i++) icons.push('king')
  let rest = l % 64
  for (; rest >= 16; rest -= 16) icons.push('sun')
  for (; rest >= 4; rest -= 4) icons.push('moon')
  for (; rest >= 1; rest -= 1) icons.push('star')
  return icons
}

/** Days until the next level. */
export function daysToNextLevel(days: number): number {
  return Math.max(0, daysForLevel(levelForDays(days) + 1) - days)
}
