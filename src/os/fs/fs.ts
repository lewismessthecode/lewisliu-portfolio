import { createStore } from 'zustand/vanilla'

/** A single virtual file system shared by Desktop, Explorer, Notepad, MS-DOS Prompt and Run…. */
export interface FsFile {
  readonly type: 'file'
  readonly name: string
  readonly content?: string
  /** Launch target for shortcuts (.lnk) and programs (.exe). */
  readonly app?: string
  readonly props?: Readonly<Record<string, unknown>>
  readonly icon?: string
  readonly readonly?: boolean
  readonly modified?: string
}

export interface FsDir {
  readonly type: 'dir'
  readonly name: string
  readonly children: readonly FsNode[]
  readonly icon?: string
  readonly readonly?: boolean
  readonly app?: string
}

export type FsNode = FsFile | FsDir

interface OverlayEntry {
  readonly type: 'file' | 'dir'
  readonly name: string
  readonly content?: string
  readonly modified: string
}

const OVERLAY_KEY = 'l98.fs'
/** User data is only writable inside these folders (everything else is the "ROM" of the site). */
export const WRITABLE_ROOTS = ['c:\\my documents', 'c:\\windows\\desktop'] as const

export const DESKTOP = 'C:\\WINDOWS\\Desktop'
export const MY_DOCUMENTS = 'C:\\My Documents'

export function normalize(path: string): string {
  const parts: string[] = []
  for (const part of path.replace(/\//g, '\\').split('\\')) {
    if (!part || part === '.') continue
    if (part === '..') parts.length > 1 && parts.pop()
    else parts.push(part)
  }
  if (!parts.length) return 'C:\\'
  if (!/^[a-z]:$/i.test(parts[0])) parts.unshift('C:')
  parts[0] = parts[0].toUpperCase()
  return parts.length === 1 ? `${parts[0]}\\` : parts.join('\\')
}

export const keyOf = (path: string) => normalize(path).toLowerCase()

export function join(dir: string, name: string): string {
  return normalize(`${dir}\\${name}`)
}

export function parentOf(path: string): string {
  const norm = normalize(path)
  const idx = norm.lastIndexOf('\\')
  return idx <= 2 ? norm.slice(0, 3) : norm.slice(0, idx)
}

export function basename(path: string): string {
  const norm = normalize(path)
  return norm.length <= 3 ? norm : norm.slice(norm.lastIndexOf('\\') + 1)
}

export function extname(name: string): string {
  const idx = name.lastIndexOf('.')
  return idx > 0 ? name.slice(idx + 1).toLowerCase() : ''
}

/** Win98 hides extensions of known file types by default. */
export function displayName(node: Pick<FsNode, 'name' | 'type'>): string {
  if (node.type === 'dir') return node.name
  return node.name.replace(/\.(lnk|exe|txt|htm|doc|url)$/i, '')
}

export function isWritable(path: string): boolean {
  const key = keyOf(path)
  return WRITABLE_ROOTS.some((root) => key === root || key.startsWith(`${root}\\`))
}

export function createFs(root: FsDir, storage: Pick<Storage, 'getItem' | 'setItem'> | null = safeStorage()) {
  const load = (): Record<string, OverlayEntry> => {
    try {
      const raw = JSON.parse(storage?.getItem(OVERLAY_KEY) ?? '{}') as Record<string, OverlayEntry>
      return raw && typeof raw === 'object' ? raw : {}
    } catch {
      return {}
    }
  }
  // Starts empty so SSR and hydration agree; hydrate() loads the user's files after mount.
  const store = createStore<{ overlay: Record<string, OverlayEntry> }>(() => ({ overlay: {} }))
  const persist = (overlay: Record<string, OverlayEntry>) => {
    store.setState({ overlay })
    try {
      storage?.setItem(OVERLAY_KEY, JSON.stringify(overlay))
    } catch {
      /* ignore quota */
    }
  }

  function staticNode(path: string): FsNode | null {
    const key = keyOf(path)
    if (key === 'c:\\') return root
    const parts = key.split('\\').slice(1)
    let node: FsNode = root
    for (const part of parts) {
      if (node.type !== 'dir') return null
      const next: FsNode | undefined = node.children.find((child) => child.name.toLowerCase() === part)
      if (!next) return null
      node = next
    }
    return node
  }

  function overlayNode(path: string): FsNode | null {
    const entry = store.getState().overlay[keyOf(path)]
    if (!entry) return null
    return entry.type === 'dir'
      ? { type: 'dir', name: entry.name, children: [] }
      : { type: 'file', name: entry.name, content: entry.content ?? '', modified: entry.modified }
  }

  const fs = {
    store,

    hydrate(): void {
      store.setState({ overlay: load() })
    },

    stat(path: string): FsNode | null {
      return overlayNode(path) ?? staticNode(path)
    },

    exists(path: string): boolean {
      return fs.stat(path) !== null
    },

    list(path: string): FsNode[] {
      const dir = fs.stat(path)
      if (!dir || dir.type !== 'dir') return []
      const key = keyOf(path)
      const extra = Object.entries(store.getState().overlay)
        .filter(([childKey]) => parentOf(childKey).toLowerCase() === key)
        .map(([childKey]) => overlayNode(childKey) as FsNode)
      const names = new Set(extra.map((node) => node.name.toLowerCase()))
      const statics = (staticNode(path) as FsDir | null)?.children ?? []
      return [...statics.filter((node) => !names.has(node.name.toLowerCase())), ...extra].sort((a, b) =>
        a.type === b.type ? 0 : a.type === 'dir' ? -1 : 1,
      )
    },

    read(path: string): string | null {
      const node = fs.stat(path)
      return node?.type === 'file' ? (node.content ?? '') : null
    },

    write(path: string, content: string): void {
      if (!isWritable(path)) throw new Error('Access denied. The disk is write-protected.')
      if (!fs.exists(parentOf(path))) throw new Error('The system cannot find the path specified.')
      const existing = fs.stat(path)
      if (existing?.type === 'dir') throw new Error('Access denied.')
      persist({
        ...store.getState().overlay,
        [keyOf(path)]: { type: 'file', name: basename(path), content, modified: new Date().toISOString() },
      })
    },

    mkdir(path: string): void {
      if (!isWritable(path)) throw new Error('Access denied. The disk is write-protected.')
      if (fs.exists(path)) throw new Error('A subdirectory or file already exists.')
      persist({
        ...store.getState().overlay,
        [keyOf(path)]: { type: 'dir', name: basename(path), modified: new Date().toISOString() },
      })
    },

    remove(path: string): void {
      const key = keyOf(path)
      const overlay = store.getState().overlay
      if (!overlay[key]) throw new Error('Access denied. The file is read-only.')
      const next = Object.fromEntries(Object.entries(overlay).filter(([k]) => k !== key && !k.startsWith(`${key}\\`)))
      persist(next)
    },

    rename(path: string, newName: string): string {
      const key = keyOf(path)
      const overlay = store.getState().overlay
      if (!overlay[key]) throw new Error('Access denied. The file is read-only.')
      if (!newName || /[\\/:*?"<>|]/.test(newName)) throw new Error('A filename cannot contain any of the following characters: \\ / : * ? " < > |')
      const target = join(parentOf(path), newName)
      const targetKey = keyOf(target)
      if (targetKey !== key && fs.exists(target)) throw new Error(`Cannot rename ${basename(path)}: A file with the name you specified already exists.`)
      const next: Record<string, OverlayEntry> = {}
      for (const [k, entry] of Object.entries(overlay)) {
        if (k === key) next[targetKey] = { ...entry, name: newName }
        else if (k.startsWith(`${key}\\`)) next[targetKey + k.slice(key.length)] = entry
        else next[k] = entry
      }
      persist(next)
      return target
    },

    /** "New Folder", "New Folder (2)", … */
    uniqueName(dir: string, base: string): string {
      const dot = base.lastIndexOf('.')
      const stem = dot > 0 ? base.slice(0, dot) : base
      const ext = dot > 0 ? base.slice(dot) : ''
      let name = base
      for (let n = 2; fs.exists(join(dir, name)); n++) name = `${stem} (${n})${ext}`
      return name
    },
  }
  return fs
}

function safeStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export type Fs = ReturnType<typeof createFs>
