import { useEffect, useRef } from 'react'

export type SaverKind = 'matrix' | 'starfield' | 'mystify'

/** Full-screen screen savers drawn on a canvas. Any input dismisses them. */
export default function Screensaver({ kind, onExit, preview = false }: { readonly kind: SaverKind; readonly onExit?: () => void; readonly preview?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const w = (canvas.width = canvas.clientWidth || 320)
    const h = (canvas.height = canvas.clientHeight || 240)
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, w, h)
    let raf = 0
    let step: () => void

    if (kind === 'matrix') {
      const size = preview ? 8 : 14
      const cols = Math.ceil(w / size)
      const drops = Array.from({ length: cols }, () => Math.random() * -h / size)
      const chars = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ0123456789LEWIS98'
      step = () => {
        ctx.fillStyle = 'rgba(0,0,0,0.08)'
        ctx.fillRect(0, 0, w, h)
        ctx.font = `${size}px 'MatrixCode', monospace`
        drops.forEach((y, i) => {
          const ch = chars[(Math.random() * chars.length) | 0]
          ctx.fillStyle = Math.random() < 0.1 ? '#ffffff' : '#00ff41'
          ctx.fillText(ch, i * size, y * size)
          drops[i] = y * size > h && Math.random() > 0.975 ? 0 : y + 0.5
        })
      }
    } else if (kind === 'starfield') {
      const stars = Array.from({ length: preview ? 80 : 400 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() }))
      step = () => {
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, w, h)
        for (const s of stars) {
          s.z -= 0.006
          if (s.z <= 0.01) Object.assign(s, { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: 1 })
          const sx = (s.x / s.z) * w * 0.5 + w / 2
          const sy = (s.y / s.z) * h * 0.5 + h / 2
          const r = Math.max(1, Math.round((1 - s.z) * 3))
          const c = Math.round(255 * (1 - s.z))
          ctx.fillStyle = `rgb(${c},${c},${c})`
          ctx.fillRect(Math.round(sx), Math.round(sy), r, r)
        }
      }
    } else {
      type P = { x: number; y: number; vx: number; vy: number }
      const mk = (): P[] => Array.from({ length: 4 }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6 }))
      const shapes = [mk(), mk()]
      const colors = ['#ff00ff', '#00ffff']
      const trails: P[][][] = [[], []]
      step = () => {
        ctx.fillStyle = '#000'
        ctx.fillRect(0, 0, w, h)
        shapes.forEach((pts, si) => {
          for (const p of pts) {
            p.x += p.vx
            p.y += p.vy
            if (p.x < 0 || p.x > w) p.vx *= -1
            if (p.y < 0 || p.y > h) p.vy *= -1
          }
          trails[si].unshift(pts.map((p) => ({ ...p })))
          trails[si].length = Math.min(trails[si].length, 6)
          ctx.strokeStyle = colors[si]
          for (const t of trails[si].filter((_, i) => i % 2 === 0)) {
            ctx.beginPath()
            t.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)))
            ctx.closePath()
            ctx.stroke()
          }
        })
      }
    }
    let last = 0
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      if (t - last < 33) return
      last = t
      step()
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [kind, preview])

  useEffect(() => {
    if (preview || !onExit) return
    const start = Date.now()
    const exit = () => Date.now() - start > 400 && onExit()
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const
    for (const e of events) window.addEventListener(e, exit)
    return () => {
      for (const e of events) window.removeEventListener(e, exit)
    }
  }, [onExit, preview])

  return <canvas ref={ref} className={preview ? 'saver-preview' : 'screensaver'} aria-hidden="true" />
}
