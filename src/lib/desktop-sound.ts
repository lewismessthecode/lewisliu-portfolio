const SOUND_KEY = 'desktop-sound'
let audio: AudioContext | undefined

const cues = {
  click: [[1380, 0, 0.012], [880, 0.011, 0.019]],
  boot: [[261.63, 0, 0.42], [392, 0.10, 0.44], [523.25, 0.21, 0.7], [659.25, 0.33, 0.61]],
  shutdown: [[523.25, 0, 0.27], [392, 0.12, 0.25], [261.63, 0.25, 0.42]],
  score: [[988, 0, 0.065], [1319, 0.06, 0.1]],
  lose: [[293.66, 0, 0.17], [196, 0.16, 0.24]],
} as const

export type DesktopCue = keyof typeof cues

export function loadSoundEnabled(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off')
  } catch {
    return
  }
}

export async function playDesktopSound(cue: DesktopCue): Promise<void> {
  try {
    if (typeof AudioContext === 'undefined') return
    audio ??= new AudioContext()
    if (audio.state === 'suspended') await audio.resume()
    if (audio.state !== 'running') return

    const now = audio.currentTime
    for (const [frequency, offset, duration] of cues[cue]) {
      const oscillator = audio.createOscillator()
      const volume = audio.createGain()
      const start = now + offset
      oscillator.type = 'triangle'
      oscillator.frequency.setValueAtTime(frequency, start)
      volume.gain.setValueAtTime(0.0001, start)
      volume.gain.exponentialRampToValueAtTime(0.045, start + Math.min(0.018, duration / 3))
      volume.gain.exponentialRampToValueAtTime(0.0001, start + duration)
      oscillator.connect(volume)
      volume.connect(audio.destination)
      oscillator.start(start)
      oscillator.stop(start + duration)
    }
  } catch {
    // Audio is optional on browsers that block or don't support it.
  }
}
