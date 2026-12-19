import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { iconSrc } from '../icons/icons'

export type MenuEntry =
  | {
      readonly label: string
      readonly onSelect?: () => void
      readonly disabled?: boolean
      readonly checked?: boolean
      readonly radio?: boolean
      readonly shortcut?: string
      readonly icon?: string
      readonly items?: readonly MenuEntry[]
      readonly bold?: boolean
    }
  | 'sep'

/** "&File" → File with the F underlined (Win98 access keys). */
export function AccessLabel({ text }: { readonly text: string }): ReactNode {
  const idx = text.indexOf('&')
  if (idx < 0 || idx === text.length - 1) return text
  return (
    <>
      {text.slice(0, idx)}
      <u className="ak">{text[idx + 1]}</u>
      {text.slice(idx + 2)}
    </>
  )
}

export function stripAccess(text: string): string {
  return text.replace('&', '')
}

export function osRoot(): HTMLElement {
  return (document.querySelector('.l98') as HTMLElement | null) ?? document.body
}

interface MenuProps {
  readonly items: readonly MenuEntry[]
  readonly x: number
  readonly y: number
  /** Alternative x when flipping (submenus flip to the parent's left edge). */
  readonly flipX?: number
  readonly onClose: () => void
  readonly onBack?: () => void
  readonly level?: number
  readonly autoFocus?: boolean
}

export function Menu({ items, x, y, flipX, onClose, onBack, level = 0, autoFocus = true }: MenuProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x, y })
  const [open, setOpen] = useState<{ index: number; x: number; y: number; flipX: number } | null>(null)
  // Exactly one highlighted ("hot") item per menu level — never hover and focus at the same time.
  const [hot, setHot] = useState<number | null>(null)
  const timer = useRef<number>(0)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const { width, height } = el.getBoundingClientRect()
    let nx = x
    let ny = y
    if (nx + width > window.innerWidth) nx = flipX !== undefined ? flipX - width : window.innerWidth - width
    if (ny + height > window.innerHeight) ny = Math.max(0, window.innerHeight - height)
    setPos({ x: Math.max(0, nx), y: ny })
    if (autoFocus && level > 0) el.querySelector<HTMLButtonElement>('.menu-item:not(:disabled)')?.focus()
  }, [x, y, flipX, autoFocus, level])

  useEffect(() => {
    if (level > 0) return
    const onDown = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('.menu, [data-menu-anchor]')) onClose()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    const onBlur = () => onClose()
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKey)
    window.addEventListener('blur', onBlur)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('blur', onBlur)
    }
  }, [level, onClose])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const openSub = (index: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect()
    setOpen({ index, x: rect.right - 3, y: rect.top - 3, flipX: rect.left + 3 })
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    // Nested submenus live inside the parent's DOM; each level handles its own keys.
    event.stopPropagation()
    const buttons = [...(ref.current?.querySelectorAll<HTMLButtonElement>(':scope > .menu-item:not(:disabled)') ?? [])]
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const delta = event.key === 'ArrowDown' ? 1 : -1
      buttons[(current + delta + buttons.length) % buttons.length]?.focus()
    } else if (event.key === 'ArrowRight' && current >= 0) {
      const index = Number(buttons[current].dataset.index)
      const entry = items[index]
      if (entry !== 'sep' && entry.items) openSub(index, buttons[current])
    } else if (event.key === 'ArrowLeft' && level > 0) {
      event.preventDefault()
      if (onBack) onBack()
      else onClose()
    } else if (event.key.length === 1) {
      const hit = buttons.find((btn) => btn.dataset.key === event.key.toLowerCase())
      hit?.click()
    }
  }

  const menu = (
    <div
      ref={ref}
      className="menu"
      role="menu"
      style={{ left: pos.x, top: pos.y }}
      onKeyDown={onKeyDown}
      onPointerLeave={() => !open && setHot(null)}
      onContextMenu={(event) => event.preventDefault()}
    >
      {items.map((entry, index) => {
        if (entry === 'sep') return <div key={`sep-${index}`} className="menu-sep" role="separator" />
        const key = entry.label.match(/&(.)/)?.[1]?.toLowerCase()
        return (
          <Fragment key={`${entry.label}-${index}`}>
            <button
              type="button"
              role="menuitem"
              className={`menu-item${hot === index || open?.index === index ? ' is-hot' : ''}`}
              disabled={entry.disabled}
              data-index={index}
              data-key={key}
              aria-haspopup={entry.items ? 'menu' : undefined}
              style={entry.bold ? { fontWeight: 700 } : undefined}
              onFocus={() => setHot(index)}
              onPointerEnter={(event) => {
                window.clearTimeout(timer.current)
                const target = event.currentTarget
                setHot(index)
                if (open && open.index !== index) setOpen(null)
                if (entry.items && !entry.disabled && open?.index !== index) timer.current = window.setTimeout(() => openSub(index, target), 80)
                target.focus({ preventScroll: true })
              }}
              onClick={(event) => {
                if (entry.items) openSub(index, event.currentTarget)
                else {
                  onClose()
                  entry.onSelect?.()
                }
              }}
            >
              <span className="mi-icon">
                {entry.icon ? (
                  <img src={iconSrc(entry.icon, 16)} width={16} height={16} alt="" />
                ) : entry.checked ? (
                  <i className={entry.radio ? 'mi-bullet' : 'mi-check'} />
                ) : null}
              </span>
              <span className="mi-label">
                <AccessLabel text={entry.label} />
              </span>
              {entry.shortcut && <span className="mi-key">{entry.shortcut}</span>}
              {entry.items && <i className="mi-sub" />}
            </button>
            {open?.index === index && entry.items && (
              <Menu
                items={entry.items}
                x={open.x}
                y={open.y}
                flipX={open.flipX}
                level={level + 1}
                onClose={() => {
                  setOpen(null)
                  ref.current?.querySelector<HTMLButtonElement>(`[data-index="${index}"]`)?.focus()
                }}
              />
            )}
          </Fragment>
        )
      })}
    </div>
  )
  // Submenus close the whole chain when an item is chosen.
  if (level > 0) return menu
  return createPortal(<MenuRoot onClose={onClose}>{menu}</MenuRoot>, osRoot())
}

function MenuRoot({ children, onClose }: { readonly children: ReactNode; readonly onClose: () => void }) {
  return (
    <div
      onClick={(event) => {
        const item = (event.target as Element).closest('.menu-item')
        if (item && !item.hasAttribute('aria-haspopup')) onClose()
      }}
    >
      {children}
    </div>
  )
}

export interface MenuBarMenu {
  readonly label: string
  readonly items: readonly MenuEntry[]
}

export function MenuBar({ menus }: { readonly menus: readonly MenuBarMenu[] }) {
  const [open, setOpen] = useState<number | null>(null)
  const [anchor, setAnchor] = useState({ x: 0, y: 0 })
  const barRef = useRef<HTMLDivElement>(null)

  const openAt = (index: number) => {
    const btn = barRef.current?.children[index] as HTMLElement | undefined
    if (!btn) return
    const rect = btn.getBoundingClientRect()
    setAnchor({ x: rect.left, y: rect.bottom })
    setOpen(index)
  }

  return (
    <div className="menu-bar" ref={barRef} role="menubar">
      {menus.map((menu, index) => (
        <button
          key={menu.label}
          type="button"
          data-menu-anchor
          className={open === index ? 'is-open' : undefined}
          onPointerDown={(event) => {
            event.preventDefault()
            if (open === index) setOpen(null)
            else openAt(index)
          }}
          onPointerEnter={() => open !== null && open !== index && openAt(index)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === 'ArrowDown') openAt(index)
          }}
        >
          <AccessLabel text={menu.label} />
        </button>
      ))}
      {open !== null && (
        <Menu
          key={open}
          items={menus[open].items}
          x={anchor.x}
          y={anchor.y}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  )
}
