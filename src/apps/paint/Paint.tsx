import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { basename, isWritable, join, MY_DOCUMENTS } from '../../os/fs/fs'
import { iconSrc } from '../../os/icons/icons'
import { useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import './paint.css'

type Tool = 'pencil' | 'brush' | 'eraser' | 'fill' | 'line' | 'rect' | 'ellipse' | 'picker'
const TOOLS: ReadonlyArray<{ id: Tool; label: string }> = [
  { id: 'pencil', label: 'Pencil' },
  { id: 'brush', label: 'Brush' },
  { id: 'eraser', label: 'Eraser' },
  { id: 'fill', label: 'Fill With Color' },
  { id: 'picker', label: 'Pick Color' },
  { id: 'line', label: 'Line' },
  { id: 'rect', label: 'Rectangle' },
  { id: 'ellipse', label: 'Ellipse' },
]
const PALETTE = [
  '#000000', '#808080', '#800000', '#808000', '#008000', '#008080', '#000080', '#800080', '#808040', '#004040', '#0080ff', '#004080', '#8000ff', '#804000',
  '#ffffff', '#c0c0c0', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ffff80', '#00ff80', '#80ffff', '#8080ff', '#ff0080', '#ff8040',
]

/** MS Paint-style editor; drawings are saved into the virtual file system as PNG data URLs. */
export default function Paint({ win }: AppProps) {
  const os = useOs()
  const initial = typeof win.props.path === 'string' ? win.props.path : null
  const canvas = useRef<HTMLCanvasElement>(null)
  const [tool, setTool] = useState<Tool>('pencil')
  const [color, setColor] = useState('#000000')
  const [bg, setBg] = useState('#ffffff')
  const [size, setSize] = useState(2)
  const [path, setPath] = useState<string | null>(initial)
  const [saveAs, setSaveAs] = useState<string | null>(null)
  const [cursor, setCursor] = useState({ x: 0, y: 0 })
  const start = useRef<{ x: number; y: number; snapshot: ImageData | null } | null>(null)

  const ctx = () => canvas.current?.getContext('2d', { willReadFrequently: true }) ?? null

  // Load an existing drawing (stored as a data URL in the text file).
  useEffect(() => {
    const c = ctx()
    if (!c || !canvas.current) return
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, canvas.current.width, canvas.current.height)
    if (initial) {
      const data = os.fs.read(initial)
      if (data?.startsWith('data:image')) {
        const img = new Image()
        img.onload = () => c.drawImage(img, 0, 0)
        img.src = data
      }
    }
    os.wm.setTitle(win.id, `${initial ? basename(initial) : 'untitled'} - Paint`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pos = (e: RPointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: Math.round(((e.clientX - r.left) / r.width) * e.currentTarget.width), y: Math.round(((e.clientY - r.top) / r.height) * e.currentTarget.height) }
  }

  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    const c = ctx()
    if (!c) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = pos(e)
    if (tool === 'fill') {
      floodFill(p.x, p.y, color)
      return
    }
    if (tool === 'picker') {
      const d = c.getImageData(p.x, p.y, 1, 1).data
      setColor(`#${[d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`)
      setTool('pencil')
      return
    }
    start.current = { ...p, snapshot: tool === 'line' || tool === 'rect' || tool === 'ellipse' ? c.getImageData(0, 0, e.currentTarget.width, e.currentTarget.height) : null }
    c.strokeStyle = tool === 'eraser' ? bg : color
    c.fillStyle = c.strokeStyle
    c.lineWidth = tool === 'brush' ? size * 3 : size
    c.lineCap = 'round'
    c.lineJoin = 'round'
    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      c.beginPath()
      c.moveTo(p.x, p.y)
      c.lineTo(p.x + 0.01, p.y + 0.01)
      c.stroke()
    }
  }

  const move = (e: RPointerEvent<HTMLCanvasElement>) => {
    const p = pos(e)
    setCursor(p)
    const s = start.current
    const c = ctx()
    if (!s || !c) return
    if (!s.snapshot) {
      c.lineTo(p.x, p.y)
      c.stroke()
      return
    }
    c.putImageData(s.snapshot, 0, 0)
    c.strokeStyle = color
    c.lineWidth = size
    c.beginPath()
    if (tool === 'line') {
      c.moveTo(s.x, s.y)
      c.lineTo(p.x, p.y)
    } else if (tool === 'rect') {
      c.rect(Math.min(s.x, p.x), Math.min(s.y, p.y), Math.abs(p.x - s.x), Math.abs(p.y - s.y))
    } else if (tool === 'ellipse') {
      c.ellipse((s.x + p.x) / 2, (s.y + p.y) / 2, Math.abs(p.x - s.x) / 2, Math.abs(p.y - s.y) / 2, 0, 0, Math.PI * 2)
    }
    c.stroke()
  }

  const up = () => {
    start.current = null
  }

  function floodFill(x: number, y: number, hex: string) {
    const c = ctx()
    const cv = canvas.current
    if (!c || !cv) return
    const img = c.getImageData(0, 0, cv.width, cv.height)
    const d = img.data
    const at = (i: number) => i * 4
    const target = [d[at(y * cv.width + x)], d[at(y * cv.width + x) + 1], d[at(y * cv.width + x) + 2]]
    const fill = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    if (target.every((v, i) => v === fill[i])) return
    const stack = [[x, y]]
    const seen = new Uint8Array(cv.width * cv.height)
    while (stack.length) {
      const [px, py] = stack.pop()!
      if (px < 0 || py < 0 || px >= cv.width || py >= cv.height) continue
      const i = py * cv.width + px
      if (seen[i]) continue
      const o = at(i)
      if (Math.abs(d[o] - target[0]) > 24 || Math.abs(d[o + 1] - target[1]) > 24 || Math.abs(d[o + 2] - target[2]) > 24) continue
      seen[i] = 1
      d[o] = fill[0]
      d[o + 1] = fill[1]
      d[o + 2] = fill[2]
      d[o + 3] = 255
      stack.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1])
    }
    c.putImageData(img, 0, 0)
  }

  const clearAll = () => {
    const c = ctx()
    const cv = canvas.current
    if (!c || !cv) return
    c.fillStyle = bg
    c.fillRect(0, 0, cv.width, cv.height)
  }

  const save = (target = path) => {
    const cv = canvas.current
    if (!cv) return
    if (!target || !isWritable(target)) {
      setSaveAs(target ? basename(target) : 'untitled.png')
      return
    }
    try {
      os.fs.write(target, cv.toDataURL('image/png'))
      setPath(target)
      os.wm.setTitle(win.id, `${basename(target)} - Paint`)
    } catch (error) {
      void os.msgBox({ title: 'Paint', icon: 'error', text: (error as Error).message })
    }
  }

  return (
    <div className="paint">
      <MenuBar
        menus={[
          {
            label: '&File',
            items: [
              { label: '&New', onSelect: () => { clearAll(); setPath(null) } },
              { label: '&Open...', onSelect: () => os.launch('explorer', { key: MY_DOCUMENTS, props: { path: MY_DOCUMENTS } }) },
              { label: '&Save', shortcut: 'Ctrl+S', onSelect: () => save() },
              { label: 'Save &As...', onSelect: () => setSaveAs(path ? basename(path) : 'untitled.png') },
              'sep',
              { label: 'Set As &Wallpaper (Centered)', onSelect: () => void os.msgBox({ title: 'Paint', icon: 'info', text: 'This would set the picture as your wallpaper. Use Control Panel ▸ Display instead.' }) },
              'sep',
              { label: 'E&xit', onSelect: () => os.wm.close(win.id) },
            ],
          },
          { label: '&Edit', items: [{ label: '&Undo', disabled: true }, { label: 'Clear &Image', shortcut: 'Ctrl+Shift+N', onSelect: clearAll }] },
          { label: '&Image', items: [{ label: '&Invert Colors', disabled: true }, { label: '&Attributes...', onSelect: () => void os.msgBox({ title: 'Attributes', icon: 'info', text: `Width: ${canvas.current?.width}  Height: ${canvas.current?.height}` }) }] },
          { label: '&Help', items: [{ label: '&About Paint', onSelect: () => void os.msgBox({ title: 'About Paint', icon: 'info', text: 'Paint for Lewis 2000\nVersion 5.0' }) }] },
        ]}
      />
      <div className="paint-body">
        <div className="paint-tools" role="toolbar" aria-label="Tools">
          {TOOLS.map((t) => (
            <button key={t.id} type="button" title={t.label} aria-label={t.label} aria-pressed={tool === t.id} className={tool === t.id ? 'is-on' : undefined} onClick={() => setTool(t.id)}>
              <img src={iconSrc(`pt-${t.id}`, 16)} width={16} height={16} alt="" />
            </button>
          ))}
        </div>
        <div className="paint-canvas-wrap sunken">
          <canvas
            ref={canvas}
            width={640}
            height={400}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerLeave={() => setCursor({ x: 0, y: 0 })}
            style={{ cursor: tool === 'picker' ? 'crosshair' : tool === 'fill' ? 'cell' : 'crosshair', touchAction: 'none' }}
          />
        </div>
      </div>
      <div className="paint-palette">
        <span className="paint-preview" style={{ background: color }} title="Foreground colour" />
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Foreground colour" />
        <div className="paint-swatches">
          {PALETTE.map((c) => (
            <button key={c} type="button" style={{ background: c }} title={c} aria-label={c} onClick={() => setColor(c)} />
          ))}
        </div>
        <label className="paint-size">
          Size
          <input type="range" min={1} max={8} value={size} onChange={(e) => setSize(Number(e.target.value))} />
        </label>
      </div>
      <div className="status-bar">
        <span>For Help, click Help Topics on the Help Menu.</span>
        <span style={{ width: 120 }}>
          {cursor.x},{cursor.y} px
        </span>
      </div>
      {saveAs !== null && (
        <div className="paint-saveas raised" role="dialog" aria-label="Save As">
          <form
            className="dlg"
            onSubmit={(e) => {
              e.preventDefault()
              const name = saveAs.trim()
              if (!name) return
              const target = join(MY_DOCUMENTS, /\.\w+$/.test(name) ? name : `${name}.png`)
              setSaveAs(null)
              save(target)
            }}
          >
            <b>Save As</b>
            <span>Save in: My Documents</span>
            <div className="dlg-row">
              <label htmlFor={`psa-${win.id}`}>File <u className="ak">n</u>ame:</label>
              <input id={`psa-${win.id}`} type="text" autoFocus value={saveAs} onChange={(e) => setSaveAs(e.target.value)} style={{ flex: 1 }} />
            </div>
            <div className="dlg-actions">
              <button type="submit" className="btn default">Save</button>
              <button type="button" className="btn" onClick={() => setSaveAs(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
