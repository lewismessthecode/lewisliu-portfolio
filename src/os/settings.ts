import { createStore } from 'zustand/vanilla'

export interface Settings {
  wallpaper: string
  wallpaperMode: 'center' | 'tile' | 'stretch'
  pattern: string
  scheme: string
  dragFullWindows: boolean
  animateWindows: boolean
  screensaver: 'none' | 'matrix' | 'starfield' | 'mystify'
  screensaverMinutes: number
  sound: boolean
  volume: number
  pet: boolean
  clock24: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  wallpaper: 'none',
  wallpaperMode: 'center',
  pattern: 'none',
  scheme: 'standard',
  dragFullWindows: false,
  animateWindows: true,
  screensaver: 'matrix',
  screensaverMinutes: 3,
  sound: true,
  volume: 0.6,
  pet: true,
  clock24: false,
}

const KEY = 'l98.settings'

/** Settings start at defaults (so SSR and hydration agree); call hydrateSettings() after mount. */
export function createSettings() {
  const store = createStore<Settings>(() => DEFAULT_SETTINGS)
  store.subscribe((state) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* ignore */
    }
  })
  return store
}

export type SettingsStore = ReturnType<typeof createSettings>

export function hydrateSettings(store: SettingsStore): void {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>
    store.setState({ ...DEFAULT_SETTINGS, ...saved })
  } catch {
    /* keep defaults */
  }
}

/** Colour schemes from the Display Properties ▸ Appearance tab. Values override theme CSS variables. */
export const SCHEMES: Record<string, { label: string; vars: Record<string, string> }> = {
  standard: { label: 'Windows Standard', vars: {} },
  teal: {
    label: 'Teal (VGA)',
    vars: { '--caption-a1': '#008080', '--caption-a2': '#008080', '--select': '#008080', '--desktop': '#000000' },
  },
  rainy: {
    label: 'Rainy Day',
    vars: {
      '--face': '#c0c0c0',
      '--caption-a1': '#4c6c8c',
      '--caption-a2': '#7ba1c7',
      '--select': '#4c6c8c',
      '--desktop': '#4c6c8c',
    },
  },
  eggplant: {
    label: 'Eggplant',
    vars: {
      '--face': '#90b0a8',
      '--light': '#b8d0c8',
      '--shadow': '#587068',
      '--caption-a1': '#580058',
      '--caption-a2': '#a058a0',
      '--caption-i1': '#587068',
      '--caption-i2': '#90b0a8',
      '--select': '#580058',
      '--desktop': '#588058',
    },
  },
  lilac: {
    label: 'Lilac',
    vars: {
      '--face': '#aea0d0',
      '--light': '#cfc5e5',
      '--shadow': '#5a4e8c',
      '--caption-a1': '#5a4e8c',
      '--caption-a2': '#aea0d0',
      '--caption-i1': '#776cad',
      '--caption-i2': '#cfc5e5',
      '--select': '#5a4e8c',
      '--desktop': '#5a4e8c',
    },
  },
  brick: {
    label: 'Brick',
    vars: {
      '--face': '#c2bfa5',
      '--light': '#dcd9c6',
      '--shadow': '#8d896a',
      '--caption-a1': '#800000',
      '--caption-a2': '#c08060',
      '--caption-i1': '#8d896a',
      '--caption-i2': '#c2bfa5',
      '--select': '#800000',
      '--desktop': '#8e5a39',
    },
  },
  storm: {
    label: 'High Contrast Black',
    vars: {
      '--face': '#000000',
      '--light': '#ffffff',
      '--hilight': '#ffffff',
      '--shadow': '#808080',
      '--window': '#000000',
      '--window-text': '#ffffff',
      '--caption-a1': '#800080',
      '--caption-a2': '#800080',
      '--select': '#800080',
      '--desktop': '#000000',
      '--gray-text': '#00ff00',
    },
  },
}

/** 8x8 desktop patterns (1 = foreground black pixel). */
export const PATTERNS: Record<string, string[] | null> = {
  none: null,
  bricks: ['11111111', '10000000', '10000000', '10000000', '11111111', '00001000', '00001000', '00001000'],
  buttons: ['01111100', '10000010', '10000010', '10000010', '10000010', '10000010', '01111100', '00000000'],
  cargoNet: ['10000001', '01000010', '00100100', '00011000', '00011000', '00100100', '01000010', '10000001'],
  diamonds: ['00010000', '00101000', '01000100', '10000010', '01000100', '00101000', '00010000', '00000000'],
  paisley: ['00110000', '01001000', '10000100', '10110100', '10110100', '01001000', '00110000', '00000000'],
  scottie: ['01000000', '01000100', '11111110', '01111110', '01111100', '01000100', '00000000', '00000000'],
  waffle: ['11111111', '10001000', '10001000', '10001000', '11111111', '10001000', '10001000', '10001000'],
}
