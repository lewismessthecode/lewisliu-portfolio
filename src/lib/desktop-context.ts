import { createContext, useContext } from 'react'

import type { PlayMode, TTTrackItem } from './ttplayer-tracks'
import type { WindowId, WindowState } from './window-state'
export type { WindowId, WindowState } from './window-state'

export interface DesktopPlayerState {
  readonly playlist: readonly TTTrackItem[]
  readonly selectedIndex: number
  readonly currentTrack: TTTrackItem | undefined
  readonly playing: boolean
  readonly paused: boolean
  readonly buffering: boolean
  readonly time: number
  readonly duration: number
  readonly volume: number
  readonly playMode: PlayMode
  readonly error: string
  readonly togglePlay: () => void
  readonly stop: () => void
  readonly prev: () => void
  readonly next: () => void
  readonly selectTrack: (index: number, autoplay?: boolean) => void
  readonly seek: (seconds: number) => void
  readonly setVolume: (volume: number) => void
  readonly cyclePlayMode: () => void
  readonly importFiles: (files: FileList | null) => void
}

export interface DesktopContextValue {
  readonly executeCommand: (cmd: string) => void
  readonly browse: (url: string) => void
  readonly openJotion: () => void
  readonly openWindow: (id: WindowId) => void
  readonly focusWindow: (id: WindowId) => void
  readonly minimizeWindow: (id: WindowId) => void
  readonly maximizeWindow: (id: WindowId) => void
  readonly closeWindow: (id: WindowId) => void
  readonly selectTask: (id: WindowId) => void
  readonly showingDesktop: boolean
  readonly toggleDesktop: () => void
  readonly requestShutdown: () => void
  readonly windows: Record<WindowId, WindowState>
  readonly activeWindow: WindowId | null
  readonly soundEnabled: boolean
  readonly toggleSound: () => void
  readonly player: DesktopPlayerState
  readonly petVisible: boolean
  readonly togglePet: () => void
  readonly showPet: () => void
}

const DesktopContext = createContext<DesktopContextValue | null>(null)
export const DesktopProvider = DesktopContext.Provider
export function useDesktop(): DesktopContextValue {
  const ctx = useContext(DesktopContext)
  if (!ctx) throw new Error('useDesktop must be used within a DesktopProvider')
  return ctx
}
