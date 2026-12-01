import { useEffect, useRef, useState } from 'react'
import { basename, isWritable, join, MY_DOCUMENTS } from '../../os/fs/fs'
import { useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import './notepad.css'

export default function Notepad({ win }: AppProps) {
  const os = useOs()
  const initialPath = typeof win.props.path === 'string' ? win.props.path : null
  const [path, setPath] = useState<string | null>(initialPath)
  const [text, setText] = useState(() => (initialPath ? os.fs.read(initialPath) ?? '' : ''))
  const [dirty, setDirty] = useState(false)
  const [wrap, setWrap] = useState(true)
  const [saveAs, setSaveAs] = useState<string | null>(null)
  const area = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    os.wm.setTitle(win.id, `${path ? basename(path) : 'Untitled'} - Notepad`)
  }, [path, os, win.id])

  const save = (target = path) => {
    if (!target || !isWritable(target)) {
      setSaveAs(target ? basename(target) : 'Untitled.txt')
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

  const stamp = () => {
    const d = new Date()
    insert(`${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} ${d.toLocaleDateString('en-US')}`)
  }

  return (
    <div
      className="notepad"
      onKeyDown={(event) => {
        if (event.key === 'F5') {
          event.preventDefault()
          stamp()
        } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
          event.preventDefault()
          save()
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
              { label: 'Save &As...', onSelect: () => setSaveAs(path ? basename(path) : 'Untitled.txt') },
              'sep',
              { label: 'Page Se&tup...', disabled: true },
              { label: '&Print', disabled: true },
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
              { label: 'Select &All', onSelect: exec((el) => el.select()) },
              { label: 'Time/&Date', shortcut: 'F5', onSelect: stamp },
              'sep',
              { label: '&Word Wrap', checked: wrap, onSelect: () => setWrap(!wrap) },
            ],
          },
          { label: '&Search', items: [{ label: '&Find...', disabled: true }, { label: 'Find &Next', shortcut: 'F3', disabled: true }] },
          { label: '&Help', items: [{ label: '&About Notepad', onSelect: () => void os.msgBox({ title: 'About Notepad', icon: 'info', text: 'Lewis98 Notepad\nVersion 4.10.2222\n\nThis product is licensed to:\nLewis Liu' }) }] },
        ]}
      />
      <textarea
        ref={area}
        className={`notepad-text${wrap ? '' : ' nowrap'}`}
        value={text}
        spellCheck={false}
        aria-label="Document"
        onChange={(event) => {
          setText(event.target.value)
          setDirty(true)
        }}
      />
      {saveAs !== null && (
        <div className="notepad-saveas raised" role="dialog" aria-label="Save As">
          <form
            className="dlg"
            onSubmit={(event) => {
              event.preventDefault()
              const name = saveAs.trim()
              if (!name) return
              const target = join(MY_DOCUMENTS, /\.\w+$/.test(name) ? name : `${name}.txt`)
              setSaveAs(null)
              save(target)
            }}
          >
            <b>Save As</b>
            <span>Save in: My Documents</span>
            <div className="dlg-row">
              <label htmlFor={`sa-${win.id}`}>File <u className="ak">n</u>ame:</label>
              <input id={`sa-${win.id}`} type="text" autoFocus value={saveAs} onChange={(e) => setSaveAs(e.target.value)} style={{ flex: 1 }} />
            </div>
            <div className="dlg-actions">
              <button type="submit" className="btn default">Save</button>
              <button type="button" className="btn" onClick={() => setSaveAs(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
      <span className="sr-only" aria-live="polite">{dirty ? 'Modified' : ''}</span>
    </div>
  )
}
