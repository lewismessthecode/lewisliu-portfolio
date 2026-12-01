import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { useStore } from 'zustand'
import { basename, DESKTOP, displayName, join, type FsNode } from '../fs/fs'
import { clipboardStore, pasteInto, setClipboard } from '../clipboard'
import { iconSrc } from '../icons/icons'
import { useFsVersion, useOs } from '../kernel'
import { Menu, type MenuEntry } from '../ui/Menu'
import { iconFor } from './file-icons'

const CELL_W = 75
const CELL_H = 75
const POS_KEY = 'l98.iconpos'

type Pos = { x: number; y: number }

function loadPositions(): Record<string, Pos> {
  try {
    return JSON.parse(localStorage.getItem(POS_KEY) ?? '{}') as Record<string, Pos>
  } catch {
    return {}
  }
}

export default function DesktopIcons({ height }: { readonly height: number }) {
  const os = useOs()
  const { fs } = os
  useFsVersion()
  const nodes = fs.list(DESKTOP)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [focus, setFocus] = useState<string | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [positions, setPositions] = useState<Record<string, Pos>>({})
  const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number; target: FsNode | null } | null>(null)
  const clip = useStore(clipboardStore)
  const [drag, setDrag] = useState<{ name: string; dx: number; dy: number } | null>(null)
  const dragRef = useRef<{ name: string; startX: number; startY: number; moved: boolean } | null>(null)
  const areaRef = useRef<HTMLDivElement>(null)

  useEffect(() => setPositions(loadPositions()), [])

  const rows = Math.max(1, Math.floor((height - 4) / CELL_H))
  const layout = useMemo(() => {
    const taken = new Set<string>()
    const result: Record<string, Pos> = {}
    for (const node of nodes) {
      const p = positions[node.name]
      if (p) {
        result[node.name] = p
        taken.add(`${p.x},${p.y}`)
      }
    }
    let slot = 0
    for (const node of nodes) {
      if (result[node.name]) continue
      let p: Pos
      do {
        p = { x: Math.floor(slot / rows), y: slot % rows }
        slot++
      } while (taken.has(`${p.x},${p.y}`))
      taken.add(`${p.x},${p.y}`)
      result[node.name] = p
    }
    return result
  }, [nodes, positions, rows])

  const savePositions = (next: Record<string, Pos>) => {
    setPositions(next)
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }

  const open = (node: FsNode) => {
    os.openPath(join(DESKTOP, node.name))
  }

  const binFull = fs.recycled().length > 0
  const isBin = (node: FsNode) => node.type === 'file' && node.props?.path === 'Recycle Bin'

  const emptyBin = async () => {
    const count = fs.recycled().length
    if (!count) return
    const answer = await os.msgBox({ title: 'Confirm Multiple File Delete', icon: 'question', text: `Are you sure you want to delete all of the ${count} item(s) in the Recycle Bin?`, buttons: ['Yes', 'No'] })
    if (answer !== 'Yes') return
    fs.emptyBin()
    os.sound('recycle')
  }

  const deleteNode = async (node: FsNode, permanent = false) => {
    const path = join(DESKTOP, node.name)
    if ((node as { readonly?: boolean }).readonly) {
      void os.msgBox({ title: 'Error Deleting File', icon: 'error', text: `Cannot delete ${displayName(node)}: Access is denied.\n\nThe source file may be in use.` })
      return
    }
    const answer = await os.msgBox({
      title: node.type === 'dir' ? 'Confirm Folder Delete' : 'Confirm File Delete',
      icon: 'question',
      text: permanent ? `Are you sure you want to delete '${displayName(node)}'?` : `Are you sure you want to send '${displayName(node)}' to the Recycle Bin?`,
      buttons: ['Yes', 'No'],
    })
    if (answer !== 'Yes') return
    try {
      if (permanent) fs.purge(path)
      else fs.remove(path)
      os.sound('recycle')
    } catch (error) {
      void os.msgBox({ title: 'Error Deleting File', icon: 'error', text: `Cannot delete ${displayName(node)}: ${(error as Error).message}` })
    }
  }

  const menuFor = (target: FsNode | null): MenuEntry[] => {
    if (!target) {
      return [
        {
          label: 'Arrange &Icons',
          items: [
            { label: 'by &Name', onSelect: () => savePositions({}) },
            { label: 'by &Type', onSelect: () => savePositions({}) },
            'sep',
            { label: '&Auto Arrange', onSelect: () => savePositions({}) },
          ],
        },
        { label: 'Lin&e up Icons', onSelect: () => savePositions({}) },
        'sep',
        { label: 'Re&fresh', onSelect: () => setSelected(new Set()) },
        'sep',
        {
          label: '&Paste',
          shortcut: 'Ctrl+V',
          disabled: !clip.paths.length,
          onSelect: () => {
            const n = pasteInto(fs, DESKTOP)
            if (n) setSelected(new Set())
          },
        },
        'sep',
        {
          label: 'Ne&w',
          items: [
            {
              label: '&Folder',
              icon: 'folder',
              onSelect: () => {
                const name = fs.uniqueName(DESKTOP, 'New Folder')
                fs.mkdir(join(DESKTOP, name))
                setSelected(new Set([name]))
                setRenaming(name)
              },
            },
            'sep',
            {
              label: 'Text Document',
              icon: 'notepad',
              onSelect: () => {
                const name = fs.uniqueName(DESKTOP, 'New Text Document.txt')
                fs.write(join(DESKTOP, name), '')
                setSelected(new Set([name]))
                setRenaming(name)
              },
            },
          ],
        },
        'sep',
        { label: 'P&roperties', onSelect: () => os.launch('display') },
      ]
    }
    const system = target.type === 'file' && Boolean(target.props?.system)
    const userItem = !(target as { readonly?: boolean }).readonly
    return [
      { label: '&Open', bold: true, onSelect: () => open(target) },
      ...(isBin(target) ? ([{ label: 'Empty Recycle &Bin', disabled: !binFull, onSelect: () => void emptyBin() }] as MenuEntry[]) : []),
      ...(target.type === 'dir' ? [{ label: '&Explore', onSelect: () => open(target) } as MenuEntry] : []),
      'sep',
      { label: 'Cu&t', shortcut: 'Ctrl+X', disabled: system, onSelect: () => setClipboard([join(DESKTOP, target.name)], 'cut') },
      { label: '&Copy', shortcut: 'Ctrl+C', onSelect: () => setClipboard([join(DESKTOP, target.name)], 'copy') },
      'sep',
      {
        label: 'Create &Shortcut',
        onSelect: () => {
          try {
            fs.createShortcut(join(DESKTOP, target.name), DESKTOP)
            setSelected(new Set())
          } catch (error) {
            void os.msgBox({ title: 'Create Shortcut', icon: 'error', text: (error as Error).message })
          }
        },
      },
      { label: '&Delete', shortcut: 'Del', disabled: system, onSelect: () => void deleteNode(target) },
      { label: 'Rena&me', shortcut: 'F2', disabled: !userItem, onSelect: () => setRenaming(target.name) },
      'sep',
      {
        label: 'P&roperties',
        onSelect: () =>
          target.type === 'file' && target.app === 'explorer' && target.props?.path === 'My Computer'
            ? os.launch('sysprops')
            : void os.msgBox({
                title: `${displayName(target)} Properties`,
                icon: 'info',
                text: `${displayName(target)}\n\nType: ${target.type === 'dir' ? 'File Folder' : target.name.endsWith('.lnk') ? 'Shortcut' : 'File'}\nLocation: ${DESKTOP}\nAttributes: ${userItem ? 'Archive' : 'Read-only'}`,
              }),
      },
    ]
  }

  const onIconPointerDown = (event: RPointerEvent<HTMLDivElement>, node: FsNode) => {
    event.stopPropagation()
    if (event.button === 2) return
    if (event.ctrlKey || event.metaKey) {
      setSelected((prev) => {
        const next = new Set(prev)
        if (next.has(node.name)) next.delete(node.name)
        else next.add(node.name)
        return next
      })
    } else if (!selected.has(node.name)) setSelected(new Set([node.name]))
    setFocus(node.name)
    if (renaming) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { name: node.name, startX: event.clientX, startY: event.clientY, moved: false }
  }

  const onIconPointerMove = (event: RPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d) return
    const dx = event.clientX - d.startX
    const dy = event.clientY - d.startY
    if (!d.moved && Math.abs(dx) + Math.abs(dy) < 5) return
    d.moved = true
    setDrag({ name: d.name, dx, dy })
  }

  const onIconPointerUp = (event: RPointerEvent<HTMLDivElement>, node: FsNode) => {
    const d = dragRef.current
    dragRef.current = null
    if (!d) return
    if (d.moved) {
      const from = layout[d.name]
      const x = Math.max(0, Math.round((from.x * CELL_W + event.clientX - d.startX) / CELL_W))
      const y = Math.max(0, Math.min(rows - 1, Math.round((from.y * CELL_H + event.clientY - d.startY) / CELL_H)))
      const occupied = Object.entries(layout).some(([name, p]) => name !== d.name && p.x === x && p.y === y)
      if (!occupied) savePositions({ ...layout, [d.name]: { x, y } })
      setDrag(null)
    } else if (event.pointerType !== 'mouse') {
      open(node)
    }
  }

  const onAreaPointerDown = (event: RPointerEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.button !== 0) return
    setSelected(new Set())
    setFocus(null)
    setRenaming(null)
    const r = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - r.left
    const y = event.clientY - r.top
    event.currentTarget.setPointerCapture(event.pointerId)
    setMarquee({ x0: x, y0: y, x1: x, y1: y })
  }

  const onAreaPointerMove = (event: RPointerEvent<HTMLDivElement>) => {
    if (!marquee) return
    const r = event.currentTarget.getBoundingClientRect()
    const next = { ...marquee, x1: event.clientX - r.left, y1: event.clientY - r.top }
    setMarquee(next)
    const left = Math.min(next.x0, next.x1)
    const right = Math.max(next.x0, next.x1)
    const top = Math.min(next.y0, next.y1)
    const bottom = Math.max(next.y0, next.y1)
    const hits = new Set<string>()
    for (const [name, p] of Object.entries(layout)) {
      const ix = p.x * CELL_W + 4
      const iy = p.y * CELL_H + 2
      if (ix + CELL_W - 8 > left && ix < right && iy + CELL_H - 4 > top && iy < bottom) hits.add(name)
    }
    setSelected(hits)
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (renaming) return
    const node = nodes.find((n) => n.name === focus)
    if (!node) return
    if (event.key === 'Enter') open(node)
    else if (event.key === 'Delete') void deleteNode(node, event.shiftKey)
    else if (event.key === 'F2' && !(node as { readonly?: boolean }).readonly) setRenaming(node.name)
    else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') {
      setClipboard([join(DESKTOP, node.name)], 'copy')
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'x' && !(node as { readonly?: boolean }).readonly) {
      setClipboard([join(DESKTOP, node.name)], 'cut')
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v') {
      if (pasteInto(fs, DESKTOP)) setSelected(new Set())
    }
  }

  const commitRename = (node: FsNode, value: string) => {
    setRenaming(null)
    const trimmed = value.trim()
    if (!trimmed || trimmed === node.name) return
    try {
      const target = fs.rename(join(DESKTOP, node.name), trimmed)
      const name = basename(target)
      setSelected(new Set([name]))
      setFocus(name)
      if (positions[node.name]) {
        const { [node.name]: p, ...rest } = positions
        savePositions({ ...rest, [name]: p })
      }
    } catch (error) {
      void os.msgBox({ title: 'Error Renaming File', icon: 'error', text: (error as Error).message })
    }
  }

  return (
    <div
      ref={areaRef}
      className="desk-icons"
      tabIndex={-1}
      onPointerDown={onAreaPointerDown}
      onPointerMove={onAreaPointerMove}
      onPointerUp={() => setMarquee(null)}
      onKeyDown={onKeyDown}
      onContextMenu={(event) => {
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        setSelected(new Set())
        setMenu({ x: event.clientX, y: event.clientY, target: null })
      }}
    >
      {nodes.map((node) => {
        const p = layout[node.name]
        const isSel = selected.has(node.name)
        const isDrag = drag?.name === node.name
        const icon = iconFor(node, binFull)
        const label = displayName(node)
        return (
          <div
            key={node.name}
            className={`desk-icon${isSel ? ' is-selected' : ''}${focus === node.name ? ' is-focus' : ''}${isDrag ? ' is-dragging' : ''}`}
            style={{
              left: p.x * CELL_W + (isDrag ? drag.dx : 0),
              top: p.y * CELL_H + (isDrag ? drag.dy : 0),
            }}
            role="button"
            tabIndex={0}
            aria-label={label}
            onPointerDown={(event) => onIconPointerDown(event, node)}
            onPointerMove={onIconPointerMove}
            onPointerUp={(event) => onIconPointerUp(event, node)}
            onDoubleClick={() => !renaming && open(node)}
            onContextMenu={(event) => {
              event.preventDefault()
              event.stopPropagation()
              setSelected(new Set([node.name]))
              setFocus(node.name)
              setMenu({ x: event.clientX, y: event.clientY, target: node })
            }}
          >
            <span className="desk-icon-img" style={{ '--icon': `url("${iconSrc(icon, 32)}")` } as React.CSSProperties}>
              <img src={iconSrc(icon, 32)} width={32} height={32} alt="" draggable={false} />
              {node.name.endsWith('.lnk') && !(node.type === 'file' && node.props?.system) && <i className="lnk-arrow" />}
            </span>
            {renaming === node.name ? (
              <textarea
                className="desk-rename"
                defaultValue={node.name}
                autoFocus
                rows={2}
                onFocus={(event) => {
                  const dot = node.name.lastIndexOf('.')
                  event.currentTarget.setSelectionRange(0, dot > 0 && node.type === 'file' ? dot : node.name.length)
                }}
                onPointerDown={(event) => event.stopPropagation()}
                onBlur={(event) => commitRename(node, event.currentTarget.value)}
                onKeyDown={(event) => {
                  event.stopPropagation()
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    event.currentTarget.blur()
                  } else if (event.key === 'Escape') setRenaming(null)
                }}
              />
            ) : (
              <span className="desk-icon-label">{label}</span>
            )}
          </div>
        )
      })}
      {marquee && (
        <div
          className="marquee"
          style={{
            left: Math.min(marquee.x0, marquee.x1),
            top: Math.min(marquee.y0, marquee.y1),
            width: Math.abs(marquee.x1 - marquee.x0),
            height: Math.abs(marquee.y1 - marquee.y0),
          }}
        />
      )}
      {menu && <Menu items={menuFor(menu.target)} x={menu.x} y={menu.y} onClose={() => setMenu(null)} />}
    </div>
  )
}
