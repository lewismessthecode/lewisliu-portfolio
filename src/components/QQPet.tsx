import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useDesktop } from '../lib/desktop-context'

type SpriteState =
  | 'idle'
  | 'running-left'
  | 'running-right'
  | 'waving'
  | 'jumping'
  | 'failed'
  | 'waiting'
  | 'running'
  | 'review'

const SPRITE_ROWS: Record<SpriteState, { readonly row: number; readonly frames: number; readonly fps: number }> = {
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

const PET_QUIPS = [
  '主人，一起听首 Lo-fi 写代码吧~ ♪',
  '点开桌面 QQ 可以和好友们聊天哦！',
  '刚刚偷吃了两条小鱼干，成长值 +2！',
  '去“开始 → Programs → Games”玩一局俄罗斯方块？',
] as const

export default function QQPet({ musicPlaying }: { readonly musicPlaying: boolean }) {
  const { openWindow, petVisible, togglePet } = useDesktop()
  const [profileOpen, setProfileOpen] = useState(false)
  const [reaction, setReaction] = useState<SpriteState | null>(null)
  const [walkState, setWalkState] = useState<'running-left' | 'running-right' | null>(null)
  const [frame, setFrame] = useState(0)
  const [boneMsg, setBoneMsg] = useState<string | null>(null)
  const [hovered, setHovered] = useState(false)
  const [stats, setStats] = useState({
    growth: 92,
    hunger: 88,
    clean: 85,
    health: 96,
    mood: 94,
  })
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const dragRef = useRef<{ startX: number; startY: number; baseX: number; baseY: number; moved: boolean } | null>(null)
  const quipIdx = useRef(0)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  const activeSprite: SpriteState =
    reaction ?? (walkState ? walkState : hovered ? 'waving' : musicPlaying ? 'jumping' : 'idle')

  const animConfig = SPRITE_ROWS[activeSprite]

  // Advance QGG spritesheet frames cleanly
  useEffect(() => {
    if (!petVisible) return
    setFrame(0)
    const intervalMs = Math.max(80, Math.round(1000 / animConfig.fps))
    const id = window.setInterval(() => {
      setFrame((prev) => (prev + 1) % animConfig.frames)
    }, intervalMs)
    return () => window.clearInterval(id)
  }, [petVisible, activeSprite, animConfig.frames, animConfig.fps])

  // Gentle occasional desktop strolling when idle
  useEffect(() => {
    if (!petVisible || reaction || profileOpen || dragRef.current || musicPlaying) {
      setWalkState(null)
      return
    }
    const wanderTimer = window.setInterval(() => {
      if (dragRef.current || profileOpen || reaction) return
      const dir: 'running-left' | 'running-right' = Math.random() < 0.5 ? 'running-left' : 'running-right'
      const step = dir === 'running-left' ? -36 : 36
      setWalkState(dir)
      let ticks = 0
      const stepId = window.setInterval(() => {
        ticks += 1
        setOffset((prev) => ({
          x: Math.min(0, Math.max(-340, prev.x + step / 8)),
          y: prev.y,
        }))
        if (ticks >= 8) {
          window.clearInterval(stepId)
          setWalkState(null)
        }
      }, 150)
    }, 9500)
    return () => window.clearInterval(wanderTimer)
  }, [petVisible, reaction, profileOpen, musicPlaying])

  if (!petVisible) return null

  const mood: 'idle' | 'happy' | 'music' | 'sleep' =
    reaction === 'waiting'
      ? 'sleep'
      : reaction
        ? 'happy'
        : musicPlaying
          ? 'music'
          : 'idle'

  function showBoneBubble(text: string, nextReaction: SpriteState | null = 'jumping') {
    if (timerRef.current) window.clearTimeout(timerRef.current)
    setReaction(nextReaction)
    setBoneMsg(text)
    if (nextReaction && nextReaction !== 'waiting') {
      timerRef.current = window.setTimeout(() => {
        setReaction(null)
      }, 3000)
    }
  }

  function feedPet() {
    setStats((s) => ({
      ...s,
      hunger: Math.min(100, s.hunger + 8),
      growth: Math.min(100, s.growth + 2),
      mood: Math.min(100, s.mood + 4),
    }))
    showBoneBubble('真香！小鱼干真好吃，饥饿值和心情都满满的~ 🐟', 'jumping')
  }

  function cleanPet() {
    setStats((s) => ({
      ...s,
      clean: Math.min(100, s.clean + 10),
      health: Math.min(100, s.health + 3),
    }))
    showBoneBubble('洗完澡香喷喷的，羽毛都在发光！✨', 'waving')
  }

  function playPet() {
    setStats((s) => ({
      ...s,
      mood: Math.min(100, s.mood + 8),
      growth: Math.min(100, s.growth + 1),
    }))
    showBoneBubble('抓到一只电子蝴蝶！今天也要开心呀 🔍', 'review')
  }

  function napPet() {
    if (reaction === 'waiting') {
      setReaction(null)
      showBoneBubble('睡醒啦！精神满满继续陪主人逛桌面~', 'waving')
    } else {
      setProfileOpen(false)
      showBoneBubble('主人，我先趴着打个盹啦~~ Zzz', 'waiting')
    }
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      baseX: offset.x,
      baseY: offset.y,
      moved: false,
    }
    setWalkState(null)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    if (!dragRef.current) return
    const dx = event.clientX - dragRef.current.startX
    const dy = event.clientY - dragRef.current.startY
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true
    setOffset({
      x: Math.min(0, Math.max(-520, dragRef.current.baseX + dx)),
      y: Math.min(10, Math.max(-420, dragRef.current.baseY + dy)),
    })
  }

  function onPointerUp() {
    const moved = dragRef.current?.moved ?? false
    dragRef.current = null
    if (!moved) {
      setProfileOpen((open) => {
        const next = !open
        if (next && !boneMsg) {
          const text = PET_QUIPS[quipIdx.current % PET_QUIPS.length]
          quipIdx.current += 1
          setBoneMsg(text)
        }
        return next
      })
    }
  }

  const statusLabel =
    mood === 'sleep'
      ? '打盹休息中'
      : walkState
        ? '散步溜达中'
        : mood === 'music'
          ? '听歌摇摆中 ♪'
          : '元气成长中'

  return (
    <div
      className={`qqpet-anchor qqpet-anchor--${mood}`}
      style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      aria-label="桌面 Q 宠"
    >
      {boneMsg && (
        <div className="qqpet-bone-dialog" role="status">
          <div className="qqpet-bone-ears" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="qqpet-bone-body">
            <p>{boneMsg}</p>
            <button type="button" className="qqpet-bone-ok" onClick={() => setBoneMsg(null)}>
              知道了
            </button>
          </div>
        </div>
      )}

      {profileOpen && (
        <section className="qqpet-card" role="dialog" aria-label="宠物档案">
          <header className="qqpet-card-header">
            <span>🐾 Q宠宝贝 · 档案 💎1</span>
            <button
              type="button"
              title="关闭档案"
              aria-label="关闭宠物档案"
              onClick={() => setProfileOpen(false)}
            >
              ×
            </button>
          </header>
          <div className="qqpet-card-rows">
            <div>昵称：Q宠宝贝</div>
            <div>等级：Lv.85 🦴🦴🦴</div>
            <div>元宝：1880 · 成长：260/小时</div>
            <div className="qqpet-bar-row">
              <span>成长</span>
              <div className="qqpet-bar">
                <i className="is-growth" style={{ width: `${stats.growth}%` }} />
              </div>
            </div>
            <div className="qqpet-bar-row">
              <span>饥饿</span>
              <div className="qqpet-bar">
                <i className="is-cyan" style={{ width: `${stats.hunger}%` }} />
              </div>
            </div>
            <div className="qqpet-bar-row">
              <span>清洁</span>
              <div className="qqpet-bar">
                <i className="is-cyan" style={{ width: `${stats.clean}%` }} />
              </div>
            </div>
            <div className="qqpet-bar-row">
              <span>健康</span>
              <div className="qqpet-bar">
                <i className="is-cyan" style={{ width: `${stats.health}%` }} />
              </div>
            </div>
            <div className="qqpet-bar-row">
              <span>心情</span>
              <div className="qqpet-bar">
                <i className="is-cyan" style={{ width: `${stats.mood}%` }} />
              </div>
            </div>
            <div>状态：{statusLabel}</div>
          </div>
          <div className="qqpet-card-footer">
            <button type="button" className="qqpet-pill qqpet-pill--pink" onClick={feedPet}>
              喂食
            </button>
            <button type="button" className="qqpet-pill" onClick={cleanPet}>
              清洁
            </button>
            <button type="button" className="qqpet-pill" onClick={playPet}>
              玩耍
            </button>
            <button type="button" className="qqpet-pill" onClick={napPet}>
              {mood === 'sleep' ? '叫醒' : '打盹'}
            </button>
            <button
              type="button"
              className="qqpet-pill"
              onClick={() => {
                setProfileOpen(false)
                openWindow('qq')
              }}
            >
              QQ
            </button>
            <button
              type="button"
              className="qqpet-pill"
              onClick={() => {
                setProfileOpen(false)
                setBoneMsg(null)
                togglePet()
              }}
            >
              隐藏
            </button>
          </div>
        </section>
      )}

      <button
        type="button"
        className="qqpet-button"
        data-custom-sound
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        title="Q宠宝贝（可拖拽，点击查看宠物档案）"
        aria-label="Q宠宝贝，点击查看宠物档案或拖拽移动"
      >
        {mood === 'music' && (
          <span className="qqpet-float qqpet-float--note" aria-hidden="true">
            ♪
          </span>
        )}
        {mood === 'happy' && (
          <span className="qqpet-float qqpet-float--heart" aria-hidden="true">
            ♥
          </span>
        )}
        {mood === 'sleep' && (
          <span className="qqpet-float qqpet-float--zzz" aria-hidden="true">
            Zzz
          </span>
        )}
        <span
          className="qqpet-sprite-sheet"
          style={{
            backgroundPosition: `${-frame * 96}px ${-animConfig.row * 104}px`,
          }}
          aria-hidden="true"
        />
      </button>
    </div>
  )
}
