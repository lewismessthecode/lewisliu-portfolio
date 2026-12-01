/** Original synthesized system sounds (no sampled OS audio). */
export type Cue =
  | 'startup'
  | 'shutdown'
  | 'ding'
  | 'chord'
  | 'error'
  | 'notify'
  | 'minimize'
  | 'restore'
  | 'menu'
  | 'click'
  | 'recycle'
  | 'tada'

let ctx: AudioContext | null = null
let master: GainNode | null = null

function audio(volume: number): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === 'undefined') return null
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  if (!ctx) {
    ctx = new AC()
    master = ctx.createGain()
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  master!.gain.value = volume
  return { ctx, out: master! }
}

interface Note {
  readonly f: number
  readonly t: number
  readonly d: number
  readonly type?: OscillatorType
  readonly g?: number
  readonly glide?: number
}

function play(notes: readonly Note[], volume: number): void {
  const a = audio(volume)
  if (!a) return
  const now = a.ctx.currentTime + 0.01
  for (const n of notes) {
    const osc = a.ctx.createOscillator()
    const gain = a.ctx.createGain()
    osc.type = n.type ?? 'triangle'
    osc.frequency.setValueAtTime(n.f, now + n.t)
    if (n.glide) osc.frequency.exponentialRampToValueAtTime(n.glide, now + n.t + n.d)
    const peak = n.g ?? 0.18
    gain.gain.setValueAtTime(0.0001, now + n.t)
    gain.gain.exponentialRampToValueAtTime(peak, now + n.t + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d)
    osc.connect(gain).connect(a.out)
    osc.start(now + n.t)
    osc.stop(now + n.t + n.d + 0.05)
  }
}

const C4 = 261.63
const hz = (semi: number) => C4 * 2 ** (semi / 12)

const cues: Record<Cue, readonly Note[]> = {
  // A warm, rising pad + bell arpeggio (Eb major add9), ~3s.
  startup: [
    ...[3, 7, 10, 14].map((s, i) => ({ f: hz(s - 12), t: 0, d: 3.2, type: 'sine' as const, g: 0.07 + i * 0.01 })),
    ...[15, 19, 22, 26, 27, 31].map((s, i) => ({ f: hz(s), t: 0.25 + i * 0.22, d: 1.6, type: 'sine' as const, g: 0.11 })),
    { f: hz(34), t: 1.7, d: 1.6, type: 'sine', g: 0.08 },
  ],
  shutdown: [
    ...[26, 22, 19, 15].map((s, i) => ({ f: hz(s), t: i * 0.28, d: 1.3, type: 'sine' as const, g: 0.12 })),
    ...[3, 10].map((s) => ({ f: hz(s - 12), t: 0.2, d: 2.2, type: 'sine' as const, g: 0.07 })),
  ],
  ding: [
    { f: hz(28), t: 0, d: 0.9, type: 'sine', g: 0.2 },
    { f: hz(40), t: 0, d: 0.4, type: 'sine', g: 0.05 },
  ],
  chord: [
    { f: hz(12), t: 0, d: 0.7, g: 0.12 },
    { f: hz(16), t: 0, d: 0.7, g: 0.12 },
    { f: hz(19), t: 0, d: 0.7, g: 0.12 },
  ],
  error: [
    { f: hz(10), t: 0, d: 0.5, type: 'square', g: 0.06 },
    { f: hz(4), t: 0.08, d: 0.5, type: 'square', g: 0.06 },
  ],
  notify: [
    { f: hz(31), t: 0, d: 0.25, type: 'sine', g: 0.16 },
    { f: hz(36), t: 0.12, d: 0.45, type: 'sine', g: 0.16 },
  ],
  minimize: [{ f: hz(24), t: 0, d: 0.12, type: 'sine', g: 0.06, glide: hz(12) }],
  restore: [{ f: hz(12), t: 0, d: 0.12, type: 'sine', g: 0.06, glide: hz(24) }],
  menu: [{ f: hz(36), t: 0, d: 0.04, type: 'sine', g: 0.05 }],
  click: [{ f: 1600, t: 0, d: 0.02, type: 'square', g: 0.02 }],
  recycle: [
    { f: 300, t: 0, d: 0.15, type: 'sawtooth', g: 0.03, glide: 120 },
    { f: 200, t: 0.1, d: 0.2, type: 'sawtooth', g: 0.03, glide: 90 },
  ],
  tada: [
    ...[0, 4, 7, 12].map((s) => ({ f: hz(s + 12), t: 0, d: 0.15, type: 'square' as const, g: 0.04 })),
    ...[0, 4, 7, 12].map((s) => ({ f: hz(s + 12), t: 0.18, d: 0.9, type: 'square' as const, g: 0.05 })),
  ],
}

export function playCue(cue: Cue, volume = 0.6): void {
  try {
    play(cues[cue], volume)
  } catch {
    /* audio unavailable */
  }
}
