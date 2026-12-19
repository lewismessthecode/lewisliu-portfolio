import { DEFAULT_SWITCH, playKeySample, type KeySwitch } from './entry/key-samples'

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
  | 'logoff'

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
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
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
  logoff: [],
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

// ─── Richer synthesis for the startup / shutdown themes ─────────────────────
// An original composition (not any OS's sound): a warm detuned pad, FM bell arpeggio and
// a shimmer tail, through a generated-impulse reverb.

let reverb: ConvolverNode | null = null

function getReverb(c: AudioContext, out: AudioNode): ConvolverNode {
  if (reverb && reverb.context === c) return reverb
  const seconds = 2.8
  const len = Math.floor(c.sampleRate * seconds)
  const ir = c.createBuffer(2, len, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch)
    let seed = 1997 + ch * 31
    for (let i = 0; i < len; i++) {
      seed = (seed * 16807) % 2147483647
      data[i] = ((seed / 2147483647) * 2 - 1) * Math.pow(1 - i / len, 3.2)
    }
  }
  reverb = c.createConvolver()
  reverb.buffer = ir
  const wet = c.createGain()
  wet.gain.value = 0.55
  reverb.connect(wet).connect(out)
  return reverb
}

function bus(c: AudioContext, out: AudioNode): GainNode {
  const g = c.createGain()
  g.connect(out)
  g.connect(getReverb(c, out))
  return g
}

/** Detuned saw pad through a slowly opening low-pass filter. */
function pad(c: AudioContext, dest: AudioNode, freqs: readonly number[], t0: number, dur: number, gain: number) {
  const filter = c.createBiquadFilter()
  filter.type = 'lowpass'
  filter.Q.value = 0.7
  filter.frequency.setValueAtTime(380, t0)
  filter.frequency.exponentialRampToValueAtTime(2400, t0 + dur * 0.45)
  filter.frequency.exponentialRampToValueAtTime(900, t0 + dur)
  const amp = c.createGain()
  amp.gain.setValueAtTime(0.0001, t0)
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.9)
  amp.gain.setValueAtTime(gain, t0 + dur - 1.4)
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  filter.connect(amp).connect(dest)
  for (const f of freqs) {
    for (const detune of [-7, 0, 7]) {
      const o = c.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = f
      o.detune.value = detune
      const g = c.createGain()
      g.gain.value = 1 / (freqs.length * 3)
      o.connect(g).connect(filter)
      o.start(t0)
      o.stop(t0 + dur + 0.1)
    }
  }
}

/** Two-operator FM bell. */
function bell(c: AudioContext, dest: AudioNode, f: number, t0: number, dur: number, gain: number) {
  const car = c.createOscillator()
  const mod = c.createOscillator()
  const modGain = c.createGain()
  const amp = c.createGain()
  car.frequency.value = f
  mod.frequency.value = f * 3.5
  modGain.gain.setValueAtTime(f * 2.2, t0)
  modGain.gain.exponentialRampToValueAtTime(f * 0.05, t0 + dur)
  amp.gain.setValueAtTime(0.0001, t0)
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.008)
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  mod.connect(modGain).connect(car.frequency)
  car.connect(amp).connect(dest)
  mod.start(t0)
  car.start(t0)
  mod.stop(t0 + dur + 0.05)
  car.stop(t0 + dur + 0.05)
}

const n = (semi: number) => 261.63 * 2 ** (semi / 12) // semitones from C4

function theme(kind: 'startup' | 'shutdown' | 'logoff', volume: number, delay = 0): boolean {
  const a = audio(volume)
  if (!a) return false
  const c = a.ctx
  const out = bus(c, a.out)
  const t = c.currentTime + 0.05 + delay
  if (kind === 'startup') {
    // Pad: Cmaj9 → Fmaj7(add9)/C → Cmaj9 colour; bells rise through a C lydian arpeggio.
    // ~2.5s: pad swell, quick rising bell arpeggio, a held top note that rings into the desktop.
    pad(c, out, [n(-12), n(-5), n(4), n(11), n(14)], t, 2.6, 0.12)
    ;[7, 12, 16, 19, 23, 26].forEach((s, i) => bell(c, out, n(s), t + 0.15 + i * 0.13, 1.6, 0.09))
    bell(c, out, n(28), t + 1.0, 1.8, 0.08)
    bell(c, out, n(31), t + 1.05, 1.9, 0.06)
    return true
  }
  if (kind === 'shutdown') {
    pad(c, out, [n(-12), n(-5), n(2), n(7), n(11)], t, 3.0, 0.1)
    ;[26, 23, 19, 14, 11, 7].forEach((s, i) => bell(c, out, n(s), t + 0.1 + i * 0.24, 2.2, 0.08))
    return true
  }
  ;[19, 14, 7].forEach((s, i) => bell(c, out, n(s), t + i * 0.18, 1.6, 0.08))
  return true
}

export function playCue(cue: Cue, volume = 0.6): void {
  try {
    if ((cue === 'startup' || cue === 'shutdown' || cue === 'logoff') && theme(cue, volume)) return
    play(cues[cue], volume)
  } catch {
    /* audio unavailable */
  }
}

// ─── Boot sound ─────────────────────────────────────────────────────────────
// Plays /boot/startup.mp3 when the site owner has dropped one in public/boot/, otherwise the
// synthesized theme. Browsers block audio before the first user gesture: the result says so.

let bootFile: Promise<string | null> | null = null
function bootFileUrl(): Promise<string | null> {
  bootFile ??= fetch('/boot/startup.mp3', { method: 'HEAD' })
    .then((r) => (r.ok && (r.headers.get('content-type') ?? '').startsWith('audio') ? '/boot/startup.mp3' : null))
    .catch(() => null)
  return bootFile
}

/** Try to play the startup sound now. Resolves 'played' or 'blocked' (no user gesture yet). */
export async function playStartup(volume: number): Promise<'played' | 'blocked'> {
  const file = await bootFileUrl()
  if (file) {
    try {
      const el = new Audio(file)
      el.volume = Math.max(0, Math.min(1, volume))
      await el.play()
      return 'played'
    } catch {
      return 'blocked'
    }
  }
  const a = audio(volume)
  if (!a) return 'blocked'
  if (a.ctx.state !== 'running') {
    await Promise.race([a.ctx.resume(), new Promise((r) => setTimeout(r, 120))])
    if ((a.ctx.state as AudioContextState) !== 'running') return 'blocked'
  }
  theme('startup', volume)
  return 'played'
}


/** Schedule on the click/key gesture so Web Audio is already unlocked when the desktop appears. */
export function scheduleEntryChime(volume: number, delay: number, sample?: string) {
  const synthesized = () => {
    try { theme('startup', volume, delay) } catch { /* sound is optional */ }
  }
  if (!sample) {
    synthesized()
    return
  }
  // A supplied recording is played directly inside the activation event, including on mobile.
  const player = new Audio(sample)
  player.volume = Math.min(1, Math.max(0, volume))
  void player.play().catch(synthesized)
}

let switchNoise: AudioBuffer | undefined
export function playPhysicalClick(kind: 'key' | 'mouse' | 'power', volume: number, profile: KeySwitch = DEFAULT_SWITCH, label?: string) {
  try {
    const a = audio(volume)
    if (!a) return
    const { ctx: c, out } = a
    if (kind === 'key') { playKeySample(c, out, profile, label); return }
    if (!switchNoise) {
      switchNoise = c.createBuffer(1, Math.round(c.sampleRate * .072), c.sampleRate)
      const data = switchNoise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const model = kind === 'mouse' ? { hz: 5100, ring: 1620, tail: .011, gain: .31, reset: .045 }
      : { hz: 640, ring: 280, tail: .045, gain: .34, reset: .039 }
    const pitch = .92 + Math.random() * .16
    for (const [offset, amplitude] of [[0, 1], [model.reset, .34]]) {
      const t = c.currentTime + offset
      const source = c.createBufferSource()
      const filter = c.createBiquadFilter()
      const gain = c.createGain()
      source.buffer = switchNoise
      filter.type = 'bandpass'
      filter.frequency.value = model.hz * pitch
      filter.Q.value = kind === 'mouse' ? 1.6 : .88
      gain.gain.setValueAtTime(.001, t)
      gain.gain.linearRampToValueAtTime(amplitude * model.gain, t + .0009)
      gain.gain.exponentialRampToValueAtTime(.001, t + model.tail)
      source.connect(filter).connect(gain).connect(out)
      source.start(t, Math.random() * .014)
      source.stop(t + model.tail + .003)
      const spring = c.createOscillator()
      const body = c.createGain()
      spring.frequency.setValueAtTime(model.ring * pitch * 1.4, t)
      spring.frequency.exponentialRampToValueAtTime(model.ring * pitch, t + .011)
      body.gain.setValueAtTime(.001, t)
      body.gain.linearRampToValueAtTime(amplitude * (kind === 'mouse' ? .016 : .057), t + .0013)
      body.gain.exponentialRampToValueAtTime(.001, t + Math.min(.022, model.tail))
      spring.connect(body).connect(out)
      spring.start(t)
      spring.stop(t + .027)
    }
  } catch { /* sound is optional */ }
}
