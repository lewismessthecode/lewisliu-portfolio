import { createContext, useContext, useSyncExternalStore, type ComponentType, type ReactNode } from 'react'
import { useStore } from 'zustand'
import type { StoreApi } from 'zustand/vanilla'
import type { SiteData } from '../lib/site-types'
import type { Track } from '../lib/ttplayer-tracks'
import type { Fs } from './fs/fs'
import { extname } from './fs/fs'
import type { Cue } from './sounds'
import type { Settings, SettingsStore } from './settings'
import type { AppWindowSpec, OpenOptions, WinInstance, Wm, WmState } from './wm/store'

export interface AppProps {
  readonly win: WinInstance
  readonly active: boolean
}

export interface AppManifest extends AppWindowSpec {
  readonly id: string
  readonly icon: string
  /** 'win98' = standard frame; 'custom' = the app draws its own skin; 'dialog' = frame without min/max. */
  readonly chrome?: 'win98' | 'custom' | 'dialog'
  readonly load: () => Promise<{ default: ComponentType<AppProps> }>
  /** Eagerly bundled component (rendered during SSR, e.g. the browser showing the portfolio). */
  readonly component?: ComponentType<AppProps>
  readonly help?: boolean
}

export interface MsgBoxOptions {
  readonly title?: string
  readonly text: string
  readonly icon?: 'info' | 'warning' | 'error' | 'question'
  readonly buttons?: readonly string[]
}

export interface Os {
  readonly wm: Wm
  readonly fs: Fs
  readonly settings: SettingsStore
  readonly data: SiteData
  readonly tracks: readonly Track[]
  readonly resumePages: { readonly en: string; readonly zh: string }
  readonly portfolio: ReactNode
  readonly apps: Readonly<Record<string, AppManifest>>
  launch(appId: string, options?: OpenOptions): string | null
  openPath(path: string): void
  sound(cue: Cue): void
  msgBox(options: MsgBoxOptions): Promise<string>
  requestShutdown(): void
  showRun(): void
}

/** Apps can veto a window close (e.g. Notepad with unsaved changes). */
const closeGuards = new Map<string, () => boolean>()
export function registerCloseGuard(winId: string, guard: (() => boolean) | null): void {
  if (guard) closeGuards.set(winId, guard)
  else closeGuards.delete(winId)
}
export function runCloseGuard(winId: string): boolean {
  const guard = closeGuards.get(winId)
  return guard ? guard() : true
}

export const OsContext = createContext<Os | null>(null)

export function useOs(): Os {
  const os = useContext(OsContext)
  if (!os) throw new Error('useOs must be used inside <OsContext.Provider>')
  return os
}

export function useWm<T>(selector: (state: WmState) => T): T {
  return useStore(useOs().wm.store, selector)
}

export function useSettings<T>(selector: (state: Settings) => T): T {
  return useStore(useOs().settings, selector)
}

/** Re-render whenever the user file overlay changes. */
export function useFsVersion(): unknown {
  const { fs } = useOs()
  return useSyncExternalStore(fs.store.subscribe, () => fs.store.getState().overlay, () => fs.store.getState().overlay)
}

export function patchSettings(store: StoreApi<Settings>, patch: Partial<Settings>): void {
  store.setState(patch)
}

/** File-type associations (extension → app id). */
export const ASSOCIATIONS: Record<string, string> = {
  txt: 'notepad',
  ini: 'notepad',
  log: 'notepad',
  bat: 'notepad',
  md: 'notepad',
  htm: 'iexplore',
  html: 'iexplore',
  url: 'iexplore',
  doc: 'wordpad',
  mp3: 'ttplayer',
}

export function associationFor(name: string): string | undefined {
  return ASSOCIATIONS[extname(name)]
}
