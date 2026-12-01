import { createStore } from 'zustand/vanilla'
import type { Fs } from './fs/fs'

/** Explorer clipboard: paths plus copy/cut mode. Cut items are removed once pasted. */
export interface Clipboard {
  paths: string[]
  mode: 'copy' | 'cut'
}

export const clipboardStore = createStore<Clipboard>(() => ({ paths: [], mode: 'copy' }))

export function setClipboard(paths: string[], mode: Clipboard['mode']): void {
  clipboardStore.setState({ paths, mode })
}

export function clearClipboard(): void {
  clipboardStore.setState({ paths: [] })
}

/** Paste the clipboard into a folder; returns how many items were pasted. */
export function pasteInto(fs: Fs, dir: string): number {
  const { paths, mode } = clipboardStore.getState()
  let count = 0
  for (const path of paths) {
    try {
      if (!fs.exists(path)) continue
      // Read-only originals can be copied; only cutting them is refused.
      if (mode === 'cut' && fs.stat(path)?.readonly) continue
      if (mode === 'cut') {
        // Move: copy, then purge the original.
        fs.copyInto(path, dir)
        fs.purge(path)
      } else fs.copyInto(path, dir)
      count++
    } catch {
      /* skip items that cannot be pasted */
    }
  }
  if (mode === 'cut') clearClipboard()
  return count
}
