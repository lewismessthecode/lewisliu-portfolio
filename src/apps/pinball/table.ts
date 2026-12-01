/** "Ship It!" table geometry, in table units (32 × 48, y grows towards the player). */
export type V = readonly [number, number]

export const TABLE_W = 32
export const TABLE_H = 48
export const BALL_R = 0.6
export const CENTER_X = 14.7

/** Top arch: half-ellipse from the left wall over the top to the right (plunger) wall. */
export function archPoints(): V[] {
  const pts: V[] = []
  for (let i = 0; i <= 28; i++) {
    const a = Math.PI + (i / 28) * Math.PI
    pts.push([16 + Math.cos(a) * 15, 11 + Math.sin(a) * 9.5])
  }
  return pts
}

/** Static wall polylines. */
export const WALLS: readonly (readonly V[])[] = [
  // Left wall down to the left inlane guide, ending just above the left flipper pivot.
  [[1, 11], [1, 34], [8.9, 40.95]],
  // Plunger lane divider and right inlane guide.
  [[28.4, 47.6], [28.4, 34], [20.5, 40.95]],
  [[28.4, 34], [28.4, 15]],
  // Outer right wall of the plunger lane.
  [[31, 11], [31, 47.6]],
  // Plunger floor (the plunger itself is simulated as a launch impulse).
  [[28.4, 47.6], [31, 47.6]],
  // FIX lane separators at the top.
  [[11.5, 4.2], [11.5, 7.6]],
  [[14.5, 3.4], [14.5, 7.6]],
  [[17.5, 3.4], [17.5, 7.6]],
  [[20.5, 4.2], [20.5, 7.6]],
  // Close the pockets behind the slingshots (wall → sling top, sling bottom → inlane guide).
  [[1, 29.8], [3.6, 30.6]],
  [[3.6, 35.6], [3.6, 36.4]],
  [[28.4, 29.8], [25.8, 30.6]],
  [[25.8, 35.6], [25.8, 36.4]],
  // A short deflector above the saucer.
  [[24.4, 18.6], [26.6, 17.2]],
]

export interface Flipper {
  readonly side: 'left' | 'right'
  readonly pivot: V
  readonly length: number
  readonly rest: number
  readonly up: number
}

export const FLIPPERS: readonly Flipper[] = [
  { side: 'left', pivot: [9, 41.4], length: 5.2, rest: 0.52, up: -0.48 },
  { side: 'right', pivot: [20.4, 41.4], length: 5.2, rest: -0.52, up: 0.48 },
]

export interface Slingshot {
  readonly points: readonly [V, V, V]
  /** Index of the kicking edge's start vertex (edge i → i+1). */
  readonly kickEdge: number
}

export const SLINGSHOTS: readonly Slingshot[] = [
  { points: [[3.6, 30.6], [7.2, 38.4], [3.6, 35.6]], kickEdge: 0 },
  { points: [[25.8, 30.6], [25.8, 35.6], [22.2, 38.4]], kickEdge: 2 },
]

export const BUMPERS: readonly { readonly c: V; readonly r: number }[] = [
  { c: [10.6, 13.6], r: 1.6 },
  { c: [18.8, 13.2], r: 1.6 },
  { c: [14.7, 18.8], r: 1.6 },
]

export const LANES: readonly V[] = [
  [13, 5.8],
  [16, 5.8],
  [19, 5.8],
]

/** Four stand-up targets along the left wall, labelled with project names. */
export const TARGETS: readonly { readonly c: V; readonly half: V }[] = [
  { c: [1.55, 17.2], half: [0.4, 1.1] },
  { c: [1.55, 20.4], half: [0.4, 1.1] },
  { c: [1.55, 23.6], half: [0.4, 1.1] },
  { c: [1.55, 26.8], half: [0.4, 1.1] },
]

export const SAUCER: { readonly c: V; readonly r: number } = { c: [24.6, 23.4], r: 0.95 }

/** One-way gate closing the top of the plunger lane (sloped so returning balls roll into play). */
export const GATE: readonly [V, V] = [[31, 12.6], [28.4, 15]]

export const PLUNGER_START: V = [29.7, 46.9]
export const DRAIN_Y = 49.5

export const RANKS = ['INTERN', 'JUNIOR DEV', 'ENGINEER', 'SENIOR ENG', 'STAFF ENG'] as const
/** Missions needed to reach each rank. */
export const RANK_AT = [0, 2, 4, 7, 10] as const
