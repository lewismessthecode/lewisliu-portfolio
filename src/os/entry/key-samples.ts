/** Real hardware recordings by Hai Nguyen / Mechvibes, CC BY 4.0. See public/entry/switches. */
export const KEY_SWITCHES = [
  { id: 'cherrymx-red-abs', name: 'Cherry MX Red', label: 'RED', color: 'red' },
  { id: 'cherrymx-black-pbt', name: 'Cherry MX Black', label: 'BLK', color: 'black' },
  { id: 'cherrymx-brown-pbt', name: 'Cherry MX Brown', label: 'BRN', color: 'brown' },
  { id: 'cherrymx-blue-abs', name: 'Cherry MX Blue', label: 'BLU', color: 'blue' },
  { id: 'eg-crystal-purple', name: 'Everglide Crystal Purple', label: 'PUR', color: 'purple' },
  { id: 'eg-oreo', name: 'Everglide Oreo', label: 'OREO', color: 'oreo' },
  { id: 'topre-purple-hybrid-pbt', name: 'Topre Purple Hybrid', label: 'TOP', color: 'topre' },
] as const
export type KeySwitch = typeof KEY_SWITCHES[number]['id']
export const DEFAULT_SWITCH: KeySwitch = 'cherrymx-red-abs'
const legacy: Record<string, KeySwitch> = { cream: DEFAULT_SWITCH, tactile: 'cherrymx-brown-pbt', clicky: 'cherrymx-blue-abs' }
export function restoreSwitch(saved: string | null): KeySwitch {
  return KEY_SWITCHES.find(({id}) => id === saved)?.id ?? (saved && Object.hasOwn(legacy, saved) ? legacy[saved] : DEFAULT_SWITCH)
}

const bytes = new Map<KeySwitch, Promise<ArrayBuffer>>()
const decoded = new Map<KeySwitch, Promise<AudioBuffer>>()
const ready = new Map<KeySwitch, AudioBuffer>()
function load(id: KeySwitch) {
  const cached = bytes.get(id)
  if (cached) return cached
  const request = fetch(`/entry/switches/${id}.wav`).then(res => {
    if (!res.ok) throw new Error('Switch recording unavailable')
    return res.arrayBuffer()
  }).catch(error => { bytes.delete(id); throw error })
  bytes.set(id, request)
  return request
}
/** Fetch one switch recording. Other profiles load when the visitor selects them. */
export function preloadKeySample(id: KeySwitch) {
  void load(id).catch(() => undefined)
}

// Each asset contains six normalized excerpts, aligned on 400 ms boundaries.
const clips = ['Q', 'A', 'S', 'D', 'SPACE', 'ENTER']
const slot = .4
let variation = 0
export function playKeySample(ctx: AudioContext, out: AudioNode, id: KeySwitch, label?: string) {
  const matched = clips.indexOf(label === ' ' ? 'SPACE' : label?.trim().toUpperCase() ?? '')
  const index = matched >= 0 ? matched : variation++ % 4
  const play = (buffer: AudioBuffer) => {
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    gain.gain.value = .72
    source.buffer = buffer
    source.connect(gain).connect(out)
    source.start(0, index * slot, slot)
  }
  const buffer = ready.get(id)
  if (buffer) { play(buffer); return }
  let pending = decoded.get(id)
  if (!pending) {
    pending = load(id).then(data => ctx.decodeAudioData(data.slice(0))).then(buffer => {
      ready.set(id, buffer)
      return buffer
    }).finally(() => decoded.delete(id))
    decoded.set(id, pending)
  }
  const requestedAt = performance.now()
  void pending.then(buffer => {
    if (performance.now() - requestedAt < 350) play(buffer)
  }).catch(() => undefined) // No synthetic fallback for a missing recording.
}
