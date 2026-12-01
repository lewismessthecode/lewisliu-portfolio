import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { patchSettings, useOs } from '../kernel'
import { usePlayer } from '../player'
import { Menu, type MenuEntry } from '../ui/Menu'

type Sprite = 'idle' | 'running-left' | 'running-right' | 'waving' | 'jumping' | 'failed' | 'waiting' | 'running' | 'review'

const ROWS: Record<Sprite, { row: number; frames: number; fps: number }> = {
  idle: { row: 0, frames: 6, fps: 5 },
  'running-left': { row: 1, frames: 8, fps: 10 },
  'running-right': { row: 2, frames: 8, fps: 10 },
  waving: { row: 3, frames: 4, fps: 7 },
  jumping: { row: 4, frames: 5, fps: 9 },
  failed: { row: 5, frames: 8, fps: 8 },
  waiting: { row: 6, frames: 6, fps: 4 },
  running: { row: 7, frames: 6, fps: 9 },
  review: { row: 8, frames: 8, fps: 7 },
}
const CELL_W = 96
const CELL_H = 104

const QUIPS = [
  '主人，一起听首歌写代码吧~ ♪',
  '双击桌面上的 QQ2008，有好友在等你哦！',
  '开始 → 程序 → 附件 → 游戏，来一局弹球？',
  '右键桌面可以新建文本文档，我帮你记着~',
]

/** QQ-style desktop pet (spritesheet from the original Q宠 assets). */
export default function Pet() {
  const os = useOs()
  const player = usePlayer()
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const [reaction, setReaction] = useState<Sprite | null>(null)
  const [walk, setWalk] = useState<Sprite | null>(null)
  const [frame, setFrame] = useState(0)
  const [bubble, setBubble] = useState<string | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const drag = useRef<{ sx: number; sy: number; bx: number; by: number; moved: boolean } | null>(null)
  const quip = useRef(0)
  const reactTimer = useRef(0)

  useEffect(() => {
    const desk = document.querySelector('.desk')
    if (desk) setPos({ x: desk.clientWidth - CELL_W - 24, y: desk.clientHeight - CELL_H - 8 })
  }, [])

  const sprite: Sprite = reaction ?? walk ?? (player.playing ? 'jumping' : 'idle')
  const cfg = ROWS[sprite]

  useEffect(() => {
    setFrame(0)
    const id = window.setInterval(() => setFrame((f) => (f + 1) % cfg.frames), Math.round(1000 / cfg.fps))
    return () => window.clearInterval(id)
  }, [sprite, cfg.frames, cfg.fps])

  useEffect(() => {
    const id = window.setInterval(() => {
      if (drag.current || reaction || player.playing || Math.random() < 0.4) return
      const dir = Math.random() < 0.5 ? -1 : 1
      setWalk(dir < 0 ? 'running-left' : 'running-right')
      let ticks = 0
      const step = window.setInterval(() => {
        ticks++
        setPos((p) => {
          if (!p) return p
          const desk = document.querySelector('.desk')
          const max = (desk?.clientWidth ?? 800) - CELL_W
          return { ...p, x: Math.max(0, Math.min(max, p.x + dir * 5)) }
        })
        if (ticks >= 12) {
          window.clearInterval(step)
          setWalk(null)
        }
      }, 110)
    }, 11000)
    return () => window.clearInterval(id)
  }, [reaction, player.playing])

  const react = (s: Sprite, text?: string, ms = 2800) => {
    window.clearTimeout(reactTimer.current)
    setReaction(s)
    if (text) setBubble(text)
    reactTimer.current = window.setTimeout(() => setReaction(null), ms)
  }

  if (!pos) return null

  const onDown = (event: RPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { sx: event.clientX, sy: event.clientY, bx: pos.x, by: pos.y, moved: false }
  }
  const onMove = (event: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const dx = event.clientX - d.sx
    const dy = event.clientY - d.sy
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true
    if (d.moved) {
      setReaction('running')
      setPos({ x: d.bx + dx, y: d.by + dy })
    }
  }
  const onUp = () => {
    const d = drag.current
    drag.current = null
    if (d?.moved) setReaction(null)
    else {
      react('waving', QUIPS[quip.current++ % QUIPS.length])
    }
  }

  const items: MenuEntry[] = [
    { label: '喂食 (&F)', onSelect: () => react('jumping', '真香！小鱼干最好吃了~') },
    { label: '洗澡 (&B)', onSelect: () => react('waving', '洗完澡香喷喷的！') },
    { label: '玩耍 (&P)', onSelect: () => react('review', '抓到一只电子蝴蝶！') },
    { label: '睡觉 (&S)', onSelect: () => react('waiting', 'Zzz…', 8000) },
    'sep',
    { label: '打开 QQ (&Q)', onSelect: () => os.launch('qq') },
    { label: '隐藏宠物 (&H)', onSelect: () => patchSettings(os.settings, { pet: false }) },
  ]

  return (
    <div className="pet" style={{ left: pos.x, top: pos.y }}>
      {bubble && (
        <div className="pet-bubble" role="status" onClick={() => setBubble(null)}>
          {bubble}
        </div>
      )}
      <div
        className="pet-sprite"
        role="img"
        aria-label="Q宠企鹅"
        style={{ backgroundPosition: `-${frame * CELL_W}px -${cfg.row * CELL_H}px` }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onContextMenu={(event) => {
          event.preventDefault()
          setMenu({ x: event.clientX, y: event.clientY })
        }}
      />
      {menu && <Menu items={items} x={menu.x} y={menu.y} onClose={() => setMenu(null)} />}
    </div>
  )
}
