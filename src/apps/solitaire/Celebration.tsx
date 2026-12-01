import { useEffect, useRef } from 'react'

/** Original win celebration: firework bursts over the felt (≈4s). */
export default function Celebration({ onDone }: { readonly onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const w = (canvas.width = canvas.clientWidth)
    const h = (canvas.height = canvas.clientHeight)
    const colors = ['#ffd200', '#ff4d6d', '#6fd0ff', '#a6ff6f', '#ffffff', '#c98bff']
    type P = { x: number; y: number; vx: number; vy: number; life: number; color: string }
    let parts: P[] = []
    const burst = () => {
      const x = w * (0.15 + Math.random() * 0.7)
      const y = h * (0.15 + Math.random() * 0.4)
      const color = colors[(Math.random() * colors.length) | 0]
      for (let i = 0; i < 70; i++) {
        const a = (i / 70) * Math.PI * 2
        const sp = 1.5 + Math.random() * 3.2
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 60 + Math.random() * 30, color })
      }
    }
    let frame = 0
    let raf = 0
    const tick = () => {
      frame++
      if (frame % 18 === 1 && frame < 200) burst()
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)'
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'source-over'
      parts = parts.filter((p) => p.life > 0)
      for (const p of parts) {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.05
        p.vx *= 0.985
        p.life--
        ctx.fillStyle = p.color
        ctx.globalAlpha = Math.min(1, p.life / 40)
        ctx.fillRect(p.x, p.y, 2, 2)
      }
      ctx.globalAlpha = 1
      if (frame < 260) raf = requestAnimationFrame(tick)
      else onDone()
    }
    raf = requestAnimationFrame(tick)
    const skip = () => onDone()
    canvas.addEventListener('pointerdown', skip)
    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointerdown', skip)
    }
  }, [onDone])
  return <canvas ref={ref} className="sol-celebrate" aria-hidden="true" />
}
