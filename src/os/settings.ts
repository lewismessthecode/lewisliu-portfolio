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
  /** The 2000s popup-storm prank. Visitors can turn it off for good. */
  prank: boolean
  /** Visits seen so far; used so the prank fires occasionally, not on every visit. */
  prankVisits: number
  /** Internet Explorer's home page (the Home button and new windows). */
  homePage: string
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
  prank: true,
  prankVisits: 0,
  homePage: 'lewis://google',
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
/** Display Properties ▸ Appearance schemes (Windows 2000 set). Values override theme CSS variables. */
export const SCHEMES: Record<string, { label: string; vars: Record<string, string> }> = {
  standard: { label: 'Windows Standard', vars: {} },
  classic: {
    label: 'Windows Classic',
    vars: {
      '--face': '#c0c0c0',
      '--light': '#dfdfdf',
      '--dkshadow': '#000000',
      '--desktop': '#008080',
      '--caption-a1': '#000080',
      '--caption-a2': '#1084d0',
      '--caption-i2': '#b5b5b5',
      '--caption-itext': '#c0c0c0',
      '--select': '#000080',
    },
  },
  spruce: {
    label: 'Spruce',
    vars: {
      '--face': '#a2c8a8',
      '--light': '#c5e1c9',
      '--shadow': '#5e9668',
      '--dkshadow': '#2b4a30',
      '--caption-a1': '#2b5934',
      '--caption-a2': '#80b08a',
      '--caption-i1': '#5e9668',
      '--caption-i2': '#a2c8a8',
      '--caption-itext': '#d8ecdb',
      '--select': '#2b5934',
      '--desktop': '#3f6f48',
    },
  },
  slate: {
    label: 'Slate',
    vars: {
      '--face': '#a8b4be',
      '--light': '#c9d1d8',
      '--shadow': '#66737e',
      '--dkshadow': '#2f363c',
      '--caption-a1': '#3c4a58',
      '--caption-a2': '#8899aa',
      '--caption-i1': '#66737e',
      '--caption-i2': '#a8b4be',
      '--select': '#3c4a58',
      '--desktop': '#4d5d6e',
    },
  },
  rose: {
    label: 'Rose',
    vars: {
      '--face': '#cfafb7',
      '--light': '#e3ccd2',
      '--shadow': '#9a6e79',
      '--dkshadow': '#4c2c34',
      '--caption-a1': '#804050',
      '--caption-a2': '#d0a0ac',
      '--caption-i1': '#9a6e79',
      '--caption-i2': '#cfafb7',
      '--select': '#804050',
      '--desktop': '#8e5a68',
    },
  },
  brick: {
    label: 'Brick',
    vars: {
      '--face': '#c2bfa5',
      '--light': '#dcd9c6',
      '--shadow': '#8d896a',
      '--dkshadow': '#403e2e',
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
      '--dkshadow': '#ffffff',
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
