import { useEffect, useMemo, useState } from 'react'
import { basename, displayName, extname, join, normalize, parentOf, type FsNode } from '../../os/fs/fs'
import { iconSrc } from '../../os/icons/icons'
import { useFsVersion, useOs, type AppProps } from '../../os/kernel'
import { iconFor } from '../../os/shell/file-icons'
import { MenuBar, type MenuEntry } from '../../os/ui/Menu'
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
}

const SPECIAL_ICON: Record<string, string> = { 'My Computer': 'computer', 'Recycle Bin': 'recycle', 'Control Panel': 'controlPanel' }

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
  const path = history[at]

  useEffect(() => {
    const next = String(win.props.path ?? '')
    if (next && next !== path) navigate(next)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.props.path])

  useEffect(() => {
    setAddress(path)
    setSelected(null)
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
        { name: 'C:', label: 'Lewis98 (C:)', icon: 'drive', kind: 'Local Disk', size: '4.3GB', open: () => navigate('C:\\') },
        { name: 'D:', label: 'Projects (D:)', icon: 'cdrom', kind: 'CD-ROM Disc', size: '650MB', open: () => navigate('D:\\') },
        { name: 'Control Panel', label: 'Control Panel', icon: 'controlPanel', kind: 'System Folder', size: '', open: () => os.launch('control') },
      ]
    }
    if (path === 'Recycle Bin') return []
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
    if (path === 'My Computer' || path === 'Recycle Bin') return
    navigate(path.length <= 3 ? 'My Computer' : parentOf(path))
  }

  const sel = entries.find((e) => e.name === selected)
  const folderName = SPECIAL_ICON[path] ? path : path.length <= 3 ? 'Lewis98 (C:)' : basename(path)
  const folderIcon = SPECIAL_ICON[path] ?? (path.length <= 3 ? 'drive' : 'folderOpen')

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
              { label: '&Delete', disabled: !sel?.node || Boolean(sel.node.readonly), onSelect: () => sel && tryDo(() => os.fs.remove(join(path, sel.name))) },
              { label: 'P&roperties', disabled: !sel, onSelect: () => sel && void os.msgBox({ title: `${sel.label} Properties`, icon: 'info', text: `${sel.label}\n\nType: ${sel.kind}\nLocation: ${path}\nSize: ${sel.size || '—'}` }) },
              'sep',
              { label: '&Close', onSelect: () => os.wm.close(win.id) },
            ],
          },
          { label: '&Edit', items: [{ label: 'Cu&t', shortcut: 'Ctrl+X', disabled: true }, { label: '&Copy', shortcut: 'Ctrl+C', disabled: true }, { label: '&Paste', shortcut: 'Ctrl+V', disabled: true }, 'sep', { label: 'Select &All', shortcut: 'Ctrl+A', disabled: true }] },
          { label: '&View', items: [...viewItems, 'sep', { label: '&Refresh', shortcut: 'F5', onSelect: () => setSelected(null) }] },
          { label: '&Go', items: [{ label: '&Back', disabled: at === 0, onSelect: () => setAt(at - 1) }, { label: '&Forward', disabled: at >= history.length - 1, onSelect: () => setAt(at + 1) }, { label: '&Up One Level', onSelect: up }, 'sep', { label: '&My Computer', onSelect: () => navigate('My Computer') }, { label: 'My &Documents', onSelect: () => navigate('C:\\My Documents') }] },
          { label: 'F&avorites', items: [{ label: 'My Portfolio', icon: 'globe', onSelect: () => os.launch('iexplore', { props: { url: 'lewis://home', nonce: Date.now() } }) }] },
          { label: '&Help', items: [{ label: '&About Lewis98', onSelect: () => os.launch('sysprops') }] },
        ]}
      />
      <div className="toolbar ex-toolbar">
        <div className="toolbar-grip" />
        <ToolButton icon="back" label="Back" disabled={at === 0} onClick={() => setAt(at - 1)} />
        <ToolButton icon="forward" label="Forward" disabled={at >= history.length - 1} onClick={() => setAt(at + 1)} />
        <ToolButton icon="up" label="Up" disabled={path === 'My Computer'} onClick={up} />
        <div className="toolbar-sep" />
        <ToolButton icon="cut" label="Cut" disabled />
        <ToolButton icon="copy" label="Copy" disabled />
        <ToolButton icon="paste" label="Paste" disabled />
        <div className="toolbar-sep" />
        <ToolButton icon="delete" label="Delete" disabled={!sel?.node || Boolean(sel.node.readonly)} onClick={() => sel && tryDo(() => os.fs.remove(join(path, sel.name)))} />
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
          ) : path === 'Recycle Bin' ? (
            <p>This folder is empty. Everything you delete on this desktop is gone for good — just like 1998.</p>
          ) : (
            <p>Select an item to view its description.</p>
          )}
        </aside>
        <div
          className={`ex-items view-${view}`}
          role="listbox"
          tabIndex={0}
          onPointerDown={(event) => event.target === event.currentTarget && setSelected(null)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && sel) sel.open()
            if (event.key === 'Backspace') up()
          }}
        >
          {view === 'details' && (
            <div className="ex-head">
              <span>Name</span>
              <span>Size</span>
              <span>Type</span>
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
              <span className="ex-label">{entry.label}</span>
              {view === 'details' && (
                <>
                  <span className="ex-col">{entry.size}</span>
                  <span className="ex-col">{entry.kind}</span>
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

function ToolButton({ icon, label, disabled, onClick }: { readonly icon: string; readonly label: string; readonly disabled?: boolean; readonly onClick?: () => void }) {
  return (
    <button type="button" className="tool-btn ex-tool" disabled={disabled} onClick={onClick} title={label}>
      <img src={iconSrc(`tb-${icon}`, 16)} width={16} height={16} alt="" />
      <span>{label}</span>
    </button>
  )
}
