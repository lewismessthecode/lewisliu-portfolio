import { useEffect, useRef, useState } from 'react'
import { basename, isWritable, join, MY_DOCUMENTS } from '../../os/fs/fs'
import { registerCloseGuard, useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import './notepad.css'

type Dialog = 'none' | 'find' | 'replace' | 'goto' | 'font' | 'saveas'

export default function Notepad({ win }: AppProps) {
  const os = useOs()
  const initialPath = typeof win.props.path === 'string' ? win.props.path : null
  const [path, setPath] = useState<string | null>(initialPath)
  const [text, setText] = useState(() => (initialPath ? os.fs.read(initialPath) ?? '' : ''))
  const [dirty, setDirty] = useState(false)
  const [wrap, setWrap] = useState(true)
  const [statusBar, setStatusBar] = useState(true)
  const [dialog, setDialog] = useState<Dialog>('none')
  const [saveAs, setSaveAs] = useState('Untitled.txt')
  const [find, setFind] = useState('')
  const [replaceWith, setReplaceWith] = useState('')
  const [font, setFont] = useState({ family: 'Lucida Console', size: 13 })
  const [pos, setPos] = useState({ line: 1, col: 1 })
  const area = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    os.wm.setTitle(win.id, `${path ? basename(path) : 'Untitled'} - Notepad`)
  }, [path, os, win.id])

  // "Do you want to save the changes?" when the window is closed.
  useEffect(() => {
    registerCloseGuard(win.id, () => {
      if (!dirty) return true
      void os
        .msgBox({ title: 'Notepad', icon: 'warning', text: `The text in ${path ? basename(path) : 'Untitled'} has changed.\n\nDo you want to save the changes?`, buttons: ['Yes', 'No', 'Cancel'] })
        .then((answer) => {
          if (answer === 'Yes') {
            if (path && isWritable(path)) save(path)
            else setDialog('saveas')
          } else if (answer === 'No') {
            setDirty(false)
            os.wm.close(win.id)
          }
        })
      return false
    })
    return () => registerCloseGuard(win.id, null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  })

  const save = (target = path) => {
    if (!target || !isWritable(target)) {
      setSaveAs(target ? basename(target) : 'Untitled.txt')
      setDialog('saveas')
      return
    }
    try {
      os.fs.write(target, text)
      setPath(target)
      setDirty(false)
    } catch (error) {
      void os.msgBox({ title: 'Notepad', icon: 'error', text: (error as Error).message })
    }
  }

  const exec = (fn: (el: HTMLTextAreaElement) => void) => () => {
    const el = area.current
    if (!el) return
    el.focus()
    fn(el)
  }

  const insert = (value: string) =>
    exec((el) => {
      const { selectionStart: s, selectionEnd: e } = el
      const next = text.slice(0, s) + value + text.slice(e)
      setText(next)
      setDirty(true)
      requestAnimationFrame(() => el.setSelectionRange(s + value.length, s + value.length))
    })()

  const findNext = () => {
    const el = area.current
    if (!el || !find) return
    const from = el.selectionEnd
    const at = text.toLowerCase().indexOf(find.toLowerCase(), from)
    const wrapped = at < 0 ? text.toLowerCase().indexOf(find.toLowerCase()) : at
    if (wrapped < 0) {
      void os.msgBox({ title: 'Notepad', icon: 'info', text: `Cannot find "${find}"` })
      return
    }
    el.focus()
    el.setSelectionRange(wrapped, wrapped + find.length)
  }

  const replaceOne = () => {
    const el = area.current
    if (!el || !find) return
    if (text.slice(el.selectionStart, el.selectionEnd).toLowerCase() === find.toLowerCase()) {
      insert(replaceWith)
      setDirty(true)
    }
    findNext()
  }

  const goTo = (line: number) => {
    const el = area.current
    if (!el) return
    const lines = text.split('\n')
    const clamped = Math.max(1, Math.min(lines.length, line))
    const at = lines.slice(0, clamped - 1).reduce((n, l) => n + l.length + 1, 0)
    el.focus()
    el.setSelectionRange(at, at)
  }

  const stamp = () => {
    const d = new Date()
    insert(`${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} ${d.toLocaleDateString('en-US')}`)
  }

  const updatePos = () => {
    const el = area.current
    if (!el) return
    const before = text.slice(0, el.selectionStart)
    const line = before.split('\n').length
    const col = before.length - before.lastIndexOf('\n')
    setPos({ line, col })
  }

  const closeAll = (d: Dialog) => setDialog(d)

  return (
    <div
      className="notepad"
      onKeyDown={(event) => {
        const meta = event.ctrlKey || event.metaKey
        if (event.key === 'F5') {
          event.preventDefault()
          stamp()
        } else if (meta && event.key.toLowerCase() === 's') {
          event.preventDefault()
          save()
        } else if (meta && event.key.toLowerCase() === 'f') {
          event.preventDefault()
          setDialog('find')
        } else if (meta && event.key.toLowerCase() === 'h') {
          event.preventDefault()
          setDialog('replace')
        } else if (meta && event.key.toLowerCase() === 'g') {
          event.preventDefault()
          setDialog('goto')
        }
      }}
    >
      <MenuBar
        menus={[
          {
            label: '&File',
            items: [
              { label: '&New', onSelect: () => os.launch('notepad', { key: `new-${Date.now()}` }) },
              { label: '&Open...', onSelect: () => os.launch('explorer', { key: MY_DOCUMENTS, props: { path: MY_DOCUMENTS } }) },
              { label: '&Save', shortcut: 'Ctrl+S', onSelect: () => save() },
              { label: 'Save &As...', onSelect: () => closeAll('saveas') },
              'sep',
              { label: 'Page Se&tup...', disabled: true },
              { label: '&Print', onSelect: () => window.print() },
              'sep',
              { label: 'E&xit', onSelect: () => os.wm.close(win.id) },
            ],
          },
          {
            label: '&Edit',
            items: [
              { label: '&Undo', shortcut: 'Ctrl+Z', onSelect: exec(() => document.execCommand('undo')) },
              'sep',
              { label: 'Cu&t', shortcut: 'Ctrl+X', onSelect: exec(() => document.execCommand('cut')) },
              { label: '&Copy', shortcut: 'Ctrl+C', onSelect: exec(() => document.execCommand('copy')) },
              { label: '&Paste', shortcut: 'Ctrl+V', onSelect: exec(() => void navigator.clipboard?.readText().then(insert)) },
              { label: 'De&lete', shortcut: 'Del', onSelect: () => insert('') },
              'sep',
              { label: 'Select &All', shortcut: 'Ctrl+A', onSelect: exec((el) => el.select()) },
              { label: 'Time/&Date', shortcut: 'F5', onSelect: stamp },
              'sep',
              { label: '&Word Wrap', checked: wrap, onSelect: () => setWrap(!wrap) },
              { label: '&Font...', onSelect: () => closeAll('font') },
            ],
          },
          {
            label: '&Search',
            items: [
              { label: '&Find...', shortcut: 'Ctrl+F', onSelect: () => closeAll('find') },
              { label: 'Find &Next', shortcut: 'F3', onSelect: findNext },
              { label: '&Replace...', shortcut: 'Ctrl+H', onSelect: () => closeAll('replace') },
              { label: '&Go To...', shortcut: 'Ctrl+G', onSelect: () => closeAll('goto') },
            ],
          },
          {
            label: '&View',
            items: [{ label: '&Status Bar', checked: statusBar, onSelect: () => setStatusBar(!statusBar) }],
          },
          { label: '&Help', items: [{ label: '&About Notepad', onSelect: () => void os.msgBox({ title: 'About Notepad', icon: 'info', text: 'Lewis 2000 Notepad\nVersion 5.00\n\nThis product is licensed to:\nLewis Liu' }) }] },
        ]}
      />
      <textarea
        ref={area}
        className={`notepad-text${wrap ? '' : ' nowrap'}`}
        value={text}
        spellCheck={false}
        aria-label="Document"
        style={{ fontFamily: `'${font.family}', monospace`, fontSize: font.size }}
        onSelect={updatePos}
        onClick={updatePos}
        onKeyUp={updatePos}
        onChange={(event) => {
          setText(event.target.value)
          setDirty(true)
        }}
      />
      {statusBar && (
        <div className="notepad-status" role="status">
          <span>Ln {pos.line}, Col {pos.col}</span>
          <span>{text.length} 字符</span>
          <span>{dirty ? '已修改' : '就绪'}</span>
        </div>
      )}

      {dialog === 'find' && (
        <MiniDialog title="Find" onClose={() => setDialog('none')}>
          <label>
            查找内容(&N): <input value={find} autoFocus onChange={(e) => setFind(e.target.value)} />
          </label>
          <div className="dlg-actions">
            <button type="button" className="btn default" onClick={findNext}>查找下一个(&F)</button>
            <button type="button" className="btn" onClick={() => setDialog('none')}>取消</button>
          </div>
        </MiniDialog>
      )}

      {dialog === 'replace' && (
        <MiniDialog title="Replace" onClose={() => setDialog('none')}>
          <label>
            查找内容(&N): <input value={find} autoFocus onChange={(e) => setFind(e.target.value)} />
          </label>
          <label>
            替换为(&P): <input value={replaceWith} onChange={(e) => setReplaceWith(e.target.value)} />
          </label>
          <div className="dlg-actions">
            <button type="button" className="btn default" onClick={replaceOne}>替换(&R)</button>
            <button type="button" className="btn" onClick={findNext}>查找下一个(&F)</button>
            <button type="button" className="btn" onClick={() => setDialog('none')}>取消</button>
          </div>
        </MiniDialog>
      )}

      {dialog === 'goto' && (
        <MiniDialog title="Go To Line" onClose={() => setDialog('none')}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const el = e.currentTarget.querySelector('input')!
              goTo(Number(el.value))
              setDialog('none')
            }}
          >
            <label>
              行号(&L): <input type="number" min={1} defaultValue={pos.line} autoFocus />
            </label>
            <div className="dlg-actions">
              <button type="submit" className="btn default">转到(&G)</button>
              <button type="button" className="btn" onClick={() => setDialog('none')}>取消</button>
            </div>
          </form>
        </MiniDialog>
      )}

      {dialog === 'font' && (
        <MiniDialog title="Font" onClose={() => setDialog('none')}>
          <div className="dlg-row">
            <label>
              字体(&F):{' '}
              <select value={font.family} onChange={(e) => setFont({ ...font, family: e.target.value })}>
                {['Lucida Console', 'Courier New', 'Tahoma', 'Georgia'].map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </label>
            <label>
              大小(&S):{' '}
              <select value={font.size} onChange={(e) => setFont({ ...font, size: Number(e.target.value) })}>
                {[10, 11, 12, 13, 14, 16, 18].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="dlg-actions">
            <button type="button" className="btn default" onClick={() => setDialog('none')}>确定</button>
            <button type="button" className="btn" onClick={() => setDialog('none')}>取消</button>
          </div>
        </MiniDialog>
      )}

      {dialog === 'saveas' && (
        <MiniDialog title="Save As" onClose={() => setDialog('none')}>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const name = saveAs.trim()
              if (!name) return
              const target = join(MY_DOCUMENTS, /\.\w+$/.test(name) ? name : `${name}.txt`)
              setDialog('none')
              save(target)
            }}
          >
            <span>Save in: My Documents</span>
            <label>
              File <u className="ak">n</u>ame: <input value={saveAs} autoFocus onChange={(e) => setSaveAs(e.target.value)} />
            </label>
            <div className="dlg-actions">
              <button type="submit" className="btn default">Save</button>
              <button type="button" className="btn" onClick={() => setDialog('none')}>Cancel</button>
            </div>
          </form>
        </MiniDialog>
      )}
    </div>
  )
}

function MiniDialog({ title, children, onClose }: { readonly title: string; readonly children: React.ReactNode; readonly onClose: () => void }) {
  return (
    <div className="notepad-dialog raised" role="dialog" aria-label={title}>
      <div className="notepad-dialog-title">
        {title}
        <button type="button" aria-label="关闭" onClick={onClose}>×</button>
      </div>
      <div className="dlg">{children}</div>
    </div>
  )
}
