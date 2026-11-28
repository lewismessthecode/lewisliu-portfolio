import { useEffect, useRef, useState } from 'react'

export type CustomDesktopItem = {
  readonly id: string
  readonly kind: 'folder' | 'text'
  readonly name: string
  readonly content: string
}

export type DesktopMenuTarget =
  | { readonly kind: 'desktop'; readonly x: number; readonly y: number }
  | { readonly kind: 'item'; readonly x: number; readonly y: number; readonly item: CustomDesktopItem }

export default function DesktopContextMenu({
  target,
  hasClipboard,
  autoArrange,
  onClose,
  onArrangeByName,
  onToggleAutoArrange,
  onLineUp,
  onRefresh,
  onPaste,
  onNewFolder,
  onNewText,
  onProperties,
  onOpenItem,
  onCopyItem,
  onRenameItem,
  onDeleteItem,
}: {
  readonly target: DesktopMenuTarget
  readonly hasClipboard: boolean
  readonly autoArrange: boolean
  readonly onClose: () => void
  readonly onArrangeByName: () => void
  readonly onToggleAutoArrange: () => void
  readonly onLineUp: () => void
  readonly onRefresh: () => void
  readonly onPaste: () => void
  readonly onNewFolder: () => void
  readonly onNewText: () => void
  readonly onProperties: () => void
  readonly onOpenItem: (item: CustomDesktopItem) => void
  readonly onCopyItem: (item: CustomDesktopItem) => void
  readonly onRenameItem: (item: CustomDesktopItem) => void
  readonly onDeleteItem: (item: CustomDesktopItem) => void
}) {
  const menuRef = useRef<HTMLDivElement>(null)
  const [sub, setSub] = useState<'arrange' | 'new' | null>(null)

  useEffect(() => {
    const onPointer = (event: MouseEvent) => {
      if (event.target instanceof Element && !menuRef.current?.contains(event.target)) {
        onClose()
      }
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const left = Math.min(target.x, Math.max(8, (typeof window !== 'undefined' ? window.innerWidth : 1024) - 185))
  const top = Math.min(target.y, Math.max(8, (typeof window !== 'undefined' ? window.innerHeight : 768) - 250))

  if (target.kind === 'item') {
    const item = target.item
    return (
      <div
        ref={menuRef}
        className="win98-context-menu"
        style={{ left, top }}
        role="menu"
        aria-label="Item context menu"
      >
        <button type="button" className="win98-ctx-item win98-ctx-bold" role="menuitem" onClick={() => { onOpenItem(item); onClose() }}>
          Open
        </button>
        <div className="win98-ctx-sep" role="separator" />
        <button type="button" className="win98-ctx-item" role="menuitem" onClick={() => { onCopyItem(item); onClose() }}>
          Copy
        </button>
        <button type="button" className="win98-ctx-item" role="menuitem" onClick={() => { onRenameItem(item); onClose() }}>
          Rename
        </button>
        <button type="button" className="win98-ctx-item" role="menuitem" onClick={() => { onDeleteItem(item); onClose() }}>
          Delete
        </button>
      </div>
    )
  }

  return (
    <div
      ref={menuRef}
      className="win98-context-menu"
      style={{ left, top }}
      role="menu"
      aria-label="Desktop context menu"
    >
      <div
        className="win98-ctx-parent"
        onMouseEnter={() => setSub('arrange')}
        onMouseLeave={() => setSub((s) => (s === 'arrange' ? null : s))}
      >
        <button
          type="button"
          className="win98-ctx-item"
          role="menuitem"
          aria-expanded={sub === 'arrange'}
          onClick={() => setSub((s) => (s === 'arrange' ? null : 'arrange'))}
        >
          <span>Arrange Icons</span>
          <span className="win98-ctx-arrow">▸</span>
        </button>
        {sub === 'arrange' && (
          <div className="win98-context-menu win98-ctx-submenu" role="menu">
            <button type="button" className="win98-ctx-item" role="menuitem" onClick={() => { onArrangeByName(); onClose() }}>
              by Name
            </button>
            <button type="button" className="win98-ctx-item" role="menuitemcheckbox" aria-checked={autoArrange} onClick={() => { onToggleAutoArrange(); onClose() }}>
              <span>{autoArrange ? '✓ ' : ''}Auto Arrange</span>
            </button>
          </div>
        )}
      </div>

      <button type="button" className="win98-ctx-item" role="menuitem" onClick={() => { onLineUp(); onClose() }}>
        Line up Icons
      </button>

      <div className="win98-ctx-sep" role="separator" />

      <button type="button" className="win98-ctx-item" role="menuitem" onClick={() => { onRefresh(); onClose() }}>
        Refresh
      </button>

      <div className="win98-ctx-sep" role="separator" />

      <button
        type="button"
        className="win98-ctx-item"
        role="menuitem"
        disabled={!hasClipboard}
        onClick={() => {
          onPaste()
          onClose()
        }}
      >
        Paste
      </button>

      <div className="win98-ctx-parent" onMouseEnter={() => setSub('new')} onMouseLeave={() => setSub((s) => (s === 'new' ? null : s))}>
        <button
          type="button"
          className="win98-ctx-item"
          role="menuitem"
          aria-expanded={sub === 'new'}
          onClick={() => setSub((s) => (s === 'new' ? null : 'new'))}
        >
          <span>New</span>
          <span className="win98-ctx-arrow">▸</span>
        </button>
        {sub === 'new' && (
          <div className="win98-context-menu win98-ctx-submenu" role="menu">
            <button type="button" className="win98-ctx-item" role="menuitem" onClick={() => { onNewFolder(); onClose() }}>
              <span className="window-folder-icon" aria-hidden="true" />
              Folder
            </button>
            <button type="button" className="win98-ctx-item" role="menuitem" onClick={() => { onNewText(); onClose() }}>
              <span className="window-document-icon" aria-hidden="true" />
              Text Document
            </button>
          </div>
        )}
      </div>

      <div className="win98-ctx-sep" role="separator" />

      <button type="button" className="win98-ctx-item" role="menuitem" onClick={() => { onProperties(); onClose() }}>
        Properties
      </button>
    </div>
  )
}
