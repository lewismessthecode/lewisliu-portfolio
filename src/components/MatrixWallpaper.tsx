import { useEffect, useRef } from 'react'

const MATRIX_GLYPHS =
  'abcdefghijklmnopqrstuvwxyz0123456789ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ'

type Drop = {
  y: number
  speed: number
  len: number
  glyphs: string[]
}

function randomGlyph(): string {
  return MATRIX_GLYPHS[Math.floor(Math.random() * MATRIX_GLYPHS.length)]
}

/**
 * Full-desktop phosphor Digital Rain canvas powered by the MIT-licensed
 * `Matrix-Code.ttf` typeface from `Rezmason/matrix`.
 */
export default function MatrixWallpaper() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const cellW = 16
    const cellH = 18
    let width = 0
    let height = 0
    let drops: Drop[] = []
    let timerId: number | null = null
    let rafId = 0

    function setup() {
      if (!canvas) return
      const parent = canvas.parentElement
      width = parent?.clientWidth || window.innerWidth
      height = parent?.clientHeight || window.innerHeight
      canvas.width = width
      canvas.height = height
      const cols = Math.max(12, Math.floor(width / cellW))
      const rows = Math.max(10, Math.ceil(height / cellH))
      drops = Array.from({ length: cols }, () => {
        const len = 10 + Math.floor(Math.random() * 16)
        return {
          y: Math.random() * (rows + len) - len,
          speed: 0.28 + Math.random() * 0.42,
          len,
          glyphs: Array.from({ length: rows + 4 }, randomGlyph),
        }
      })
    }

    function drawFrame() {
      if (!ctx) return
      ctx.fillStyle = '#010402'
      ctx.fillRect(0, 0, width, height)

      ctx.font = `16px 'MatrixCode', 'MS Gothic', monospace`
      ctx.textBaseline = 'top'
      ctx.textAlign = 'center'

      for (let c = 0; c < drops.length; c++) {
        const drop = drops[c]
        const headRow = Math.floor(drop.y)
        const x = c * cellW + cellW / 2

        // Mutate a random character occasionally for organic shimmer
        if (!reducedMotion && Math.random() < 0.08) {
          const mutIdx = Math.floor(Math.random() * drop.glyphs.length)
          drop.glyphs[mutIdx] = randomGlyph()
        }

        for (let offset = 0; offset < drop.len; offset++) {
          const row = headRow - offset
          const y = row * cellH
          if (y < -cellH || y > height) continue

          const glyph = drop.glyphs[((row % drop.glyphs.length) + drop.glyphs.length) % drop.glyphs.length]
          if (offset === 0) {
            ctx.shadowColor = '#6dff8f'
            ctx.shadowBlur = 9
            ctx.fillStyle = '#ebfff2'
          } else {
            ctx.shadowBlur = 0
            const alpha = Math.max(0.06, 1 - offset / drop.len)
            const green = Math.round(90 + 165 * alpha)
            ctx.fillStyle = `rgba(0, ${green}, 48, ${alpha.toFixed(2)})`
          }
          ctx.fillText(glyph, x, y)
        }
        ctx.shadowBlur = 0

        if (!reducedMotion) {
          drop.y += drop.speed
          if ((headRow - drop.len) * cellH > height) {
            drop.y = -Math.random() * 10
            drop.speed = 0.28 + Math.random() * 0.44
          }
        }
      }
    }

    setup()
    drawFrame()

    if (!reducedMotion) {
      let last = 0
      const loop = (ts: number) => {
        if (ts - last >= 38) {
          last = ts
          drawFrame()
        }
        rafId = requestAnimationFrame(loop)
      }
      rafId = requestAnimationFrame(loop)
    }

    const onResize = () => {
      if (timerId) window.clearTimeout(timerId)
      timerId = window.setTimeout(() => {
        setup()
        drawFrame()
      }, 120)
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(rafId)
      if (timerId) window.clearTimeout(timerId)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return <canvas ref={canvasRef} className="matrix-wallpaper-canvas" aria-hidden="true" />
}
