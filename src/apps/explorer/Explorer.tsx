import { useEffect, useMemo, useState } from 'react'
import { basename, displayName, extname, join, normalize, parentOf, type FsNode } from '../../os/fs/fs'
import { iconSrc } from '../../os/icons/icons'
import { useFsVersion, useOs, type AppProps } from '../../os/kernel'
import { iconFor } from '../../os/shell/file-icons'
import { MenuBar, type MenuEntry } from '../../os/ui/Menu'
import { clipboardStore, pasteInto, setClipboard } from '../../os/clipboard'
import { useStore } from 'zustand'
import './explorer.css'

type View = 'large' | 'small' | 'list' | 'details'

interface Entry {
  readonly name: string
  readonly label: string
  readonly icon: string
  readonly kind: string
  readonly size: string
  readonly open: () => void
  readonly node?: FsNode
  /** Recycle Bin entries: id inside the bin + where they came from. */
  readonly recycledId?: string
  readonly origin?: string
  readonly deletedAt?: string
}

const SPECIAL_ICON: Record<string, string> = { 'My Computer': 'computer', 'Recycle Bin': 'recycle', 'Control Panel': 'controlPanel', 'My Network Places': 'network' }

function kindOf(node: FsNode): string {
  if (node.type === 'dir') return 'File Folder'
  if (node.name.endsWith('.lnk')) return 'Shortcut'
  const ext = extname(node.name)
  return (
    { txt: 'Text Document', htm: 'HTML Document', doc: 'WordPad Document', mp3: 'MP3 Audio', exe: 'Application', com: 'MS-DOS Application', ini: 'Configuration Settings', bat: 'MS-DOS Batch File', sys: 'System file' }[ext] ??
    `${ext.toUpperCase()} File`
  )
}

function sizeOf(node: FsNode): string {
  if (node.type === 'dir') return ''
  const bytes = node.content?.length ?? (node.app ? 1024 * (3 + (node.name.length % 9)) : 512)
  return `${Math.max(1, Math.ceil(bytes / 1024))}KB`
}

export default function Explorer({ win }: AppProps) {
  const os = useOs()
  useFsVersion()
  const initial = String(win.props.path ?? 'My Computer')
  const [history, setHistory] = useState<string[]>([initial])
  const [at, setAt] = useState(0)
  const [view, setView] = useState<View>('large')
  const [selected, setSelected] = useState<string | null>(null)
  const [address, setAddress] = useState(initial)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [folders, setFolders] = useState(false)
  const clip = useStore(clipboardStore)
  const path = history[at]

  useEffect(() => {
    const next = String(win.props.path ?? '')
    if (next && next !== path) navigate(next)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.props.path])

  useEffect(() => {
    setAddress(path)
    setSelected(null)
    if (path === 'Recycle Bin') setView('details')
    const title = path === 'My Computer' || path === 'Recycle Bin' ? path : path.length <= 3 ? `(${path.slice(0, 2)})` : basename(path)
    os.wm.setTitle(win.id, title)
  }, [path, os, win.id])

  function navigate(target: string) {
    const norm = SPECIAL_ICON[target] ? target : normalize(target)
    if (norm.toUpperCase().startsWith('A:')) {
      void os.msgBox({ title: 'A:\\', icon: 'error', text: 'A:\\ is not accessible.\n\nThe device is not ready.', buttons: ['Retry', 'Cancel'] })
      return
    }
    if (norm.toUpperCase().startsWith('D:')) {
      navigate('C:\\My Documents\\Projects')
      return
    }
    if (!SPECIAL_ICON[norm] && !os.fs.exists(norm)) {
      void os.msgBox({ title: 'Address', icon: 'error', text: `Cannot find '${target}'. Make sure the path or Internet address is correct.` })
      return
    }
    if (norm === 'Control Panel') {
      os.launch('control')
      return
    }
    setHistory((h) => [...h.slice(0, at + 1), norm])
    setAt((a) => a + 1)
  }

  const entries: Entry[] = useMemo(() => {
    if (path === 'My Computer') {
      return [
        { name: 'A:', label: '3½ Floppy (A:)', icon: 'floppy', kind: '3½ Inch Floppy Disk', size: '', open: () => navigate('A:\\') },
        { name: 'C:', label: 'Local Disk (C:)', icon: 'drive', kind: 'Local Disk', size: '4.3GB', open: () => navigate('C:\\') },
        { name: 'D:', label: 'Projects (D:)', icon: 'cdrom', kind: 'CD-ROM Disc', size: '650MB', open: () => navigate('D:\\') },
        { name: 'Control Panel', label: 'Control Panel', icon: 'controlPanel', kind: 'System Folder', size: '', open: () => os.launch('control') },
      ]
    }
    if (path === 'My Network Places') {
      return [
        { name: 'Entire Network', label: 'Entire Network', icon: 'network', kind: 'Network Folder', size: '', open: () => void os.msgBox({ title: 'Entire Network', icon: 'info', text: '无法浏览整个网络：\n这台电脑没有连接任何局域网。' }) },
        { name: 'LEWIS-PC', label: 'LEWIS-PC', icon: 'computer', kind: 'Computer', size: '', open: () => void os.msgBox({ title: 'LEWIS-PC', icon: 'info', text: '这就是你正在用的这台电脑。' }) },
        { name: '192.168.1.101', label: '192.168.1.101', icon: 'computer', kind: 'Computer', size: '', open: () => void os.msgBox({ title: '网络', icon: 'error', text: '找不到网络路径。\n\n可能是对方关机了，或者网线被猫咬断了。' }) },
      ]
    }
    if (path === 'Recycle Bin') {
      return os.fs.recycled().map((item) => ({
        name: item.id,
        label: item.name,
        icon: item.type === 'dir' ? 'folder' : iconFor({ type: 'file', name: item.name }),
        kind: item.type === 'dir' ? 'File Folder' : kindOf({ type: 'file', name: item.name }),
        size: '',
        recycledId: item.id,
        origin: item.origin,
        deletedAt: item.deletedAt ? new Date(item.deletedAt).toLocaleString('en-US') : '',
        open: () => restore(item.id),
      }))
    }
    return os.fs.list(path).map((node) => ({
      name: node.name,
      label: displayName(node),
      icon: iconFor(node),
      kind: kindOf(node),
      size: sizeOf(node),
      node,
      open: () => (node.type === 'dir' ? navigate(join(path, node.name)) : os.openPath(join(path, node.name))),
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, os, os.fs.store.getState().overlay])

  const up = () => {
    if (path === 'My Computer' || path === 'Recycle Bin' || path === 'My Network Places') return
    navigate(path.length <= 3 ? 'My Computer' : parentOf(path))
  }

  const sel = entries.find((e) => e.name === selected)
  const inBin = path === 'Recycle Bin'

  function restore(id: string) {
    tryDo(() => {
      os.fs.restore(id)
      setSelected(null)
    })
  }

  async function emptyBin() {
    const count = os.fs.recycled().length
    if (!count) return
    const answer = await os.msgBox({ title: 'Confirm Multiple File Delete', icon: 'question', text: `Are you sure you want to delete all of the ${count} item(s) in the Recycle Bin?`, buttons: ['Yes', 'No'] })
    if (answer !== 'Yes') return
    os.fs.emptyBin()
    os.sound('recycle')
  }

  async function deleteSelected(permanent: boolean) {
    if (!sel) return
    if (sel.recycledId) {
      const answer = await os.msgBox({ title: 'Confirm File Delete', icon: 'question', text: `Are you sure you want to delete '${sel.label}'?`, buttons: ['Yes', 'No'] })
      if (answer === 'Yes') tryDo(() => os.fs.purge(`C:\\RECYCLED\\${sel.recycledId}\\${sel.label}`))
      return
    }
    if (!sel.node || sel.node.readonly) return
    const answer = await os.msgBox({
      title: 'Confirm File Delete',
      icon: 'question',
      text: permanent ? `Are you sure you want to delete '${sel.label}'?` : `Are you sure you want to send '${sel.label}' to the Recycle Bin?`,
      buttons: ['Yes', 'No'],
    })
    if (answer !== 'Yes') return
    tryDo(() => (permanent ? os.fs.purge(join(path, sel.name)) : os.fs.remove(join(path, sel.name))))
    os.sound('recycle')
  }
  const folderName = SPECIAL_ICON[path] ? path : path.length <= 3 ? 'Local Disk (C:)' : basename(path)
  const folderIcon = inBin ? (entries.length ? 'recycleFull' : 'recycle') : SPECIAL_ICON[path] ?? (path.length <= 3 ? 'drive' : 'folderOpen')

  const viewItems: MenuEntry[] = (
    [
      ['large', 'Lar&ge Icons'],
      ['small', 'S&mall Icons'],
      ['list', '&List'],
      ['details', '&Details'],
    ] as const
  ).map(([v, label]) => ({ label, radio: true, checked: view === v, onSelect: () => setView(v) }))

  return (
    <div className="explorer">
      <MenuBar
        menus={[
          {
            label: '&File',
            items: [
              { label: '&Open', disabled: !sel, bold: true, onSelect: () => sel?.open() },
              'sep',
              {
                label: 'Ne&w',
                disabled: !os.fs.exists(path) || path === 'C:\\',
                items: [
                  { label: '&Folder', icon: 'folder', onSelect: () => tryDo(() => os.fs.mkdir(join(path, os.fs.uniqueName(path, 'New Folder')))) },
                  { label: 'Text Document', icon: 'notepad', onSelect: () => tryDo(() => os.fs.write(join(path, os.fs.uniqueName(path, 'New Text Document.txt')), '')) },
                ],
              },
              'sep',
              ...(inBin
                ? ([
                    { label: '&Restore', disabled: !sel, onSelect: () => sel?.recycledId && restore(sel.recycledId) },
                    { label: 'Empty Recycle &Bin', disabled: !entries.length, onSelect: () => void emptyBin() },
                    'sep',
                  ] as MenuEntry[])
                : []),
              {
                label: 'Create S&hortcut',
                disabled: !sel || Boolean(sel.recycledId),
                onSelect: () =>
                  sel &&
                  tryDo(() => {
                    if (!sel.recycledId) os.fs.createShortcut(join(path, sel.name), path)
                  }),
              },
              { label: '&Delete', disabled: !sel || (!sel.recycledId && (!sel.node || Boolean(sel.node.readonly))), onSelect: () => void deleteSelected(false) },
              { label: 'P&roperties', disabled: !sel, onSelect: () => sel && void os.msgBox({ title: `${sel.label} Properties`, icon: 'info', text: `${sel.label}\n\nType: ${sel.kind}\nLocation: ${path}\nSize: ${sel.size || '—'}` }) },
              'sep',
              { label: '&Close', onSelect: () => os.wm.close(win.id) },
            ],
          },
          {
            label: '&Edit',
            items: [
              { label: 'Cu&t', shortcut: 'Ctrl+X', disabled: !sel || Boolean(sel.recycledId) || Boolean(sel.node?.readonly), onSelect: () => sel && setClipboard([join(path, sel.name)], 'cut') },
              { label: '&Copy', shortcut: 'Ctrl+C', disabled: !sel || Boolean(sel.recycledId), onSelect: () => sel && setClipboard([join(path, sel.name)], 'copy') },
              { label: '&Paste', shortcut: 'Ctrl+V', disabled: !clip.paths.length || inBin, onSelect: () => (pasteInto(os.fs, path), setSelected(null)) },
              { label: 'Rena&me', shortcut: 'F2', disabled: !sel || Boolean(sel.recycledId) || Boolean(sel.node?.readonly), onSelect: () => sel && setRenaming(sel.name) },
              'sep',
              { label: 'Select &All', shortcut: 'Ctrl+A', disabled: true },
            ],
          },
          { label: '&View', items: [...viewItems, 'sep', { label: '&Refresh', shortcut: 'F5', onSelect: () => setSelected(null) }] },
          { label: '&Go', items: [{ label: '&Back', disabled: at === 0, onSelect: () => setAt(at - 1) }, { label: '&Forward', disabled: at >= history.length - 1, onSelect: () => setAt(at + 1) }, { label: '&Up One Level', onSelect: up }, 'sep', { label: '&My Computer', onSelect: () => navigate('My Computer') }, { label: 'My &Documents', onSelect: () => navigate('C:\\My Documents') }] },
          { label: 'F&avorites', items: [{ label: 'My Portfolio', icon: 'globe', onSelect: () => os.launch('iexplore', { props: { url: 'lewis://home', nonce: Date.now() } }) }] },
          { label: '&Help', items: [{ label: '&About Lewis 2000', onSelect: () => os.launch('about') }] },
        ]}
      />
      <div className="toolbar ex-toolbar">
        <div className="toolbar-grip" />
        {/* Win2000 default layout, "selective text on right". */}
        <ToolButton icon="back" label="Back" text disabled={at === 0} onClick={() => setAt(at - 1)} />
        <ToolButton icon="forward" label="Forward" disabled={at >= history.length - 1} onClick={() => setAt(at + 1)} />
        <ToolButton icon="up" label="Up" disabled={path === 'My Computer'} onClick={up} />
        <div className="toolbar-sep" />
        <ToolButton icon="search" label="Search" text onClick={() => os.launch('iexplore', { props: { url: 'lewis://google', nonce: Date.now() } })} />
        <ToolButton icon="favorites" label="Folders" text onClick={() => setFolders((f) => !f)} />
        <ToolButton icon="history" label="History" text disabled={at === 0} onClick={() => setAt(0)} />
        <div className="toolbar-sep" />
        <ToolButton icon="cut" label="Cut" disabled={!sel || Boolean(sel.recycledId) || Boolean(sel.node?.readonly)} onClick={() => sel && setClipboard([join(path, sel.name)], 'cut')} />
        <ToolButton icon="copy" label="Copy" disabled={!sel || Boolean(sel.recycledId)} onClick={() => sel && setClipboard([join(path, sel.name)], 'copy')} />
        <ToolButton icon="paste" label="Paste" disabled={!clip.paths.length || inBin} onClick={() => (pasteInto(os.fs, path), setSelected(null))} />
        <ToolButton icon="delete" label="Delete" disabled={!sel || (!sel.recycledId && (!sel.node || Boolean(sel.node.readonly)))} onClick={() => void deleteSelected(false)} />
        <ToolButton icon="props" label="Properties" disabled={!sel} onClick={() => sel && void os.msgBox({ title: `${sel.label} Properties`, icon: 'info', text: `${sel.label}\n\nType: ${sel.kind}\nLocation: ${path}` })} />
        <div className="toolbar-sep" />
        <ToolButton icon="views" label="Views" onClick={() => setView((v) => (({ large: 'small', small: 'list', list: 'details', details: 'large' }) as const)[v])} />
      </div>
      <form
        className="toolbar ex-address"
        onSubmit={(event) => {
          event.preventDefault()
          navigate(address)
        }}
      >
        <div className="toolbar-grip" />
        <label htmlFor={`addr-${win.id}`}>A<u className="ak">d</u>dress</label>
        <div className="ex-address-field">
          <img src={iconSrc(folderIcon, 16)} width={16} height={16} alt="" />
          <input id={`addr-${win.id}`} type="text" value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>
      </form>
      <div className="ex-main sunken">
        {folders && (
          <aside className="ex-folders" aria-label="Folders">
            {['My Computer', 'C:\\', 'C:\\My Documents', 'C:\\My Documents\\Projects', 'C:\\My Documents\\Writing', 'C:\\My Documents\\My Music', 'C:\\WINNT'].map((p) => (
              <button key={p} type="button" className={path === p ? 'is-on' : ''} onClick={() => navigate(p)}>
                <img src={iconSrc(p.includes('WINNT') ? 'settings' : p === 'My Computer' ? 'computer' : 'folder', 16)} width={16} height={16} alt="" />
                {p === 'C:\\' ? 'Local Disk (C:)' : p.split('\\').pop()}
              </button>
            ))}
          </aside>
        )}
        <aside className="ex-webview">
          <img src={iconSrc(folderIcon, 32)} width={32} height={32} alt="" />
          <h2>{folderName}</h2>
          <div className="ex-webview-rule" />
          {sel ? (
            <p>
              <b>{sel.label}</b>
              <br />
              {sel.kind}
              {sel.size && (
                <>
                  <br />
                  Size: {sel.size}
                </>
              )}
            </p>
          ) : inBin ? (
            <>
              <p>{entries.length ? 'This folder contains files and folders that you have deleted from your computer. To restore an item, select it and choose Restore.' : 'The Recycle Bin is empty.'}</p>
              <p>
                <button type="button" className="btn small" disabled={!entries.length} onClick={() => void emptyBin()}>
                  Empty Recycle Bin
                </button>
              </p>
            </>
          ) : (
            <p>Select an item to view its description.</p>
          )}
        </aside>
        <div
          className={`ex-items view-${view}`}
          role="listbox"
          tabIndex={0}
          onPointerDown={(event) => {
            // Keep keyboard focus in the list so Ctrl+C/V, F2 and Delete work after a click.
            event.currentTarget.focus()
            if (event.target === event.currentTarget) setSelected(null)
          }}
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && sel && !sel.recycledId) {
              const k = event.key.toLowerCase()
              if (k === 'c' || k === 'x') {
                event.preventDefault()
                setClipboard([join(path, sel.name)], k === 'c' ? 'copy' : 'cut')
                return
              }
              if (k === 'v') {
                event.preventDefault()
                pasteInto(os.fs, path)
                return
              }
            }
            if (event.key === 'F2' && sel && !sel.recycledId && !sel.node?.readonly) {
              event.preventDefault()
              setRenaming(sel.name)
              return
            }
            if (event.key === 'Delete') void deleteSelected(event.shiftKey)
            if (event.key === 'Enter' && sel) sel.open()
            if (event.key === 'Backspace') up()
          }}
        >
          {view === 'details' && (
            <div className="ex-head">
              <span>Name</span>
              <span>{inBin ? 'Original Location' : 'Size'}</span>
              <span>{inBin ? 'Date Deleted' : 'Type'}</span>
            </div>
          )}
          {entries.map((entry) => (
            <div
              key={entry.name}
              role="option"
              aria-selected={selected === entry.name}
              className={`ex-item${selected === entry.name ? ' is-selected' : ''}`}
              onPointerDown={() => setSelected(entry.name)}
              onDoubleClick={entry.open}
              onPointerUp={(event) => event.pointerType !== 'mouse' && entry.open()}
            >
              <span className="ex-icon" style={{ '--icon': `url("${iconSrc(entry.icon, view === 'large' ? 32 : 16)}")` } as React.CSSProperties}>
                <img src={iconSrc(entry.icon, view === 'large' ? 32 : 16)} alt="" draggable={false} />
              </span>
              {renaming === entry.name ? (
                <input
                  className="ex-rename"
                  autoFocus
                  defaultValue={entry.name}
                  aria-label="重命名"
                  onPointerDown={(e) => e.stopPropagation()}
                  onFocus={(e) => {
                    const dot = entry.name.lastIndexOf('.')
                    e.currentTarget.setSelectionRange(0, dot > 0 ? dot : entry.name.length)
                  }}
                  onBlur={(e) => {
                    const next = e.currentTarget.value.trim()
                    setRenaming(null)
                    if (next && next !== entry.name)
                      tryDo(() => {
                        os.fs.rename(join(path, entry.name), next)
                        setSelected(next)
                      })
                  }}
                  onKeyDown={(e) => {
                    e.stopPropagation()
                    if (e.key === 'Enter') e.currentTarget.blur()
                    if (e.key === 'Escape') setRenaming(null)
                  }}
                />
              ) : (
                <span className="ex-label">{entry.label}</span>
              )}
              {view === 'details' && (
                <>
                  <span className="ex-col">{inBin ? entry.origin : entry.size}</span>
                  <span className="ex-col">{inBin ? entry.deletedAt : entry.kind}</span>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="status-bar">
        <span>{sel ? `Type: ${sel.kind}` : `${entries.length} object(s)`}</span>
        <span style={{ width: 120 }}>{path === 'My Computer' ? '' : sel?.size ?? ''}</span>
        <span style={{ width: 140 }}>
          <img src={iconSrc('computer', 16)} width={16} height={16} alt="" style={{ verticalAlign: -4, marginRight: 4 }} />
          My Computer
        </span>
      </div>
    </div>
  )

  function tryDo(fn: () => void) {
    try {
      fn()
    } catch (error) {
      void os.msgBox({ title: 'Error', icon: 'error', text: (error as Error).message })
    }
  }
}

function ToolButton({ icon, label, text, disabled, onClick }: { readonly icon: string; readonly label: string; readonly text?: boolean; readonly disabled?: boolean; readonly onClick?: () => void }) {
  return (
    <button type="button" className={`tool-btn ex-tool${text ? ' has-text' : ''}`} disabled={disabled} onClick={onClick} title={label} aria-label={label}>
      <img src={iconSrc(`tb-${icon}`, 16)} width={16} height={16} alt="" />
      {text && <span>{label}</span>}
    </button>
  )
}
