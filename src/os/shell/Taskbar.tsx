import { useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { qqStore } from '../../apps/qq/store'
import { iconSrc } from '../icons/icons'
import { patchSettings, useOs, useSettings, useWm } from '../kernel'
import { usePlayer } from '../player'
import { Menu, type MenuEntry } from '../ui/Menu'
import StartMenu from './StartMenu'

function useClock() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const id = window.setInterval(() => setNow(new Date()), 10_000)
    return () => window.clearInterval(id)
  }, [])
  return now
}

function Tooltip({ text, anchor }: { readonly text: string; readonly anchor: DOMRect }) {
  return (
    <div className="tooltip" style={{ left: Math.min(anchor.left, window.innerWidth - 220), top: anchor.top - 22 }}>
      {text}
    </div>
  )
}

function VolumePopup({ onClose }: { readonly onClose: () => void }) {
  const os = useOs()
  const volume = useSettings((s) => s.volume)
  const sound = useSettings((s) => s.sound)
  const player = usePlayer()
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (!(event.target as Element).closest('.volume-popup, .tray-volume')) onClose()
    }
    document.addEventListener('pointerdown', onDown, true)
    return () => document.removeEventListener('pointerdown', onDown, true)
  }, [onClose])
  return (
    <div className="volume-popup raised" role="dialog" aria-label="Volume">
      <span>Volume</span>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(volume * 100)}
        aria-label="Volume"
        className="vertical"
        onChange={(event) => {
          const v = Number(event.target.value) / 100
          patchSettings(os.settings, { volume: v })
          player.setVolume(v)
        }}
      />
      <label className="check">
        <input type="checkbox" checked={!sound} onChange={(event) => patchSettings(os.settings, { sound: !event.target.checked })} />
        <span>Mute</span>
      </label>
    </div>
  )
}

export default function Taskbar() {
  const os = useOs()
  const windows = useWm((s) => s.windows)
  const active = useWm((s) => s.active)
  const clock24 = useSettings((s) => s.clock24)
  const soundOn = useSettings((s) => s.sound)
  const prankOn = useSettings((s) => s.prank)
  const qq = useStore(qqStore)
  const player = usePlayer()
  const [startOpen, setStartOpen] = useState(false)
  const [tip, setTip] = useState<{ text: string; rect: DOMRect } | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuEntry[] } | null>(null)
  const [volumeOpen, setVolumeOpen] = useState(false)
  const [flash, setFlash] = useState(false)
  const tipTimer = useRef(0)
  const now = useClock()

  useEffect(() => {
    if (!qq.unread) return setFlash(false)
    const id = window.setInterval(() => setFlash((f) => !f), 450)
    return () => window.clearInterval(id)
  }, [qq.unread])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey && event.key === 'Escape') || event.key === 'Meta') {
        event.preventDefault()
        setStartOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const showTip = (text: string, el: HTMLElement) => {
    window.clearTimeout(tipTimer.current)
    tipTimer.current = window.setTimeout(() => setTip({ text, rect: el.getBoundingClientRect() }), 600)
  }
  const hideTip = () => {
    window.clearTimeout(tipTimer.current)
    setTip(null)
  }

  const time = now
    ? now.toLocaleTimeString(clock24 ? 'en-GB' : 'en-US', { hour: 'numeric', minute: '2-digit', hour12: !clock24 })
    : ''
  const date = now?.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) ?? ''
  const tasks = Object.values(windows)

  return (
    <div className="taskbar" role="toolbar" aria-label="Taskbar" onContextMenu={(event) => event.preventDefault()}>
      <button
        type="button"
        className={`btn start-btn${startOpen ? ' is-pressed' : ''}`}
        aria-expanded={startOpen}
        aria-haspopup="menu"
        onPointerDown={(event) => {
          event.preventDefault()
          if (!startOpen) os.sound('menu')
          setStartOpen((open) => !open)
        }}
        onKeyDown={(event) => event.key === 'Enter' && setStartOpen((open) => !open)}
      >
        <img src={iconSrc('logo', 16)} width={16} height={16} alt="" />
        <b>Start</b>
      </button>
      <div className="toolbar-sep" />
      <div className="toolbar-grip" />
      <div className="quick-launch">
        {[
          { icon: 'desktop', label: 'Show Desktop', onClick: () => os.wm.toggleDesktop() },
          { icon: 'globe', label: 'Launch Internet Explorer Browser', onClick: () => os.launch('iexplore') },
          { icon: 'qq', label: 'QQ2008', onClick: () => os.launch('qq') },
          { icon: 'cd', label: 'TTPlayer 千千静听', onClick: () => os.launch('ttplayer') },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            className="tool-btn ql-btn"
            aria-label={item.label}
            onClick={item.onClick}
            onPointerEnter={(event) => showTip(item.label, event.currentTarget)}
            onPointerLeave={hideTip}
          >
            <img src={iconSrc(item.icon === 'desktop' ? 'computer' : item.icon, 16)} width={16} height={16} alt="" />
          </button>
        ))}
      </div>
      <div className="toolbar-sep" />
      <div className="toolbar-grip" />
      <div className="tasks">
        {tasks.map((win) => {
          const manifest = os.apps[win.appId]
          const pressed = active === win.id && win.state !== 'minimized'
          return (
            <button
              key={win.id}
              type="button"
              data-task-id={win.id}
              className={`btn task-btn${pressed ? ' is-pressed' : ''}`}
              onClick={() => os.wm.taskClick(win.id)}
              onPointerEnter={(event) => showTip(win.title, event.currentTarget)}
              onPointerLeave={hideTip}
              onContextMenu={(event) => {
                event.preventDefault()
                setMenu({
                  x: event.clientX,
                  y: event.clientY,
                  items: [
                    { label: '&Restore', disabled: win.state !== 'minimized', onSelect: () => os.wm.restore(win.id) },
                    { label: 'Mi&nimize', disabled: win.state === 'minimized', onSelect: () => os.wm.minimize(win.id) },
                    { label: 'Ma&ximize', disabled: win.state === 'maximized', onSelect: () => os.wm.toggleMaximize(win.id) },
                    'sep',
                    { label: '&Close', bold: true, shortcut: 'Alt+F4', onSelect: () => os.wm.close(win.id) },
                  ],
                })
              }}
            >
              <img src={iconSrc(manifest?.icon ?? 'document', 16)} width={16} height={16} alt="" />
              <span>{win.title}</span>
            </button>
          )
        })}
      </div>
      <div className="tray">
        {qq.loggedIn && (
          <button
            type="button"
            className="tray-icon"
            aria-label={qq.unread ? `QQ: ${qq.unread} new message(s)` : 'QQ'}
            onClick={() => (qq.unread ? qqStore.getState().openUnread() : os.launch('qq'))}
            onPointerEnter={(event) => showTip(qq.unread ? '您有新消息' : `QQ: ${qq.nick} (${qq.number})`, event.currentTarget)}
            onPointerLeave={hideTip}
          >
            <img src={iconSrc('qq', 16)} width={16} height={16} alt="" style={{ visibility: flash ? 'hidden' : undefined, filter: qq.status === 'offline' ? 'grayscale(1)' : undefined }} />
          </button>
        )}
        {(player.playing || player.paused) && (
          <button
            type="button"
            className="tray-icon"
            aria-label="TTPlayer"
            onClick={() => os.launch('ttplayer')}
            onPointerEnter={(event) => showTip(`千千静听 - ${player.currentTrack?.title ?? ''}`, event.currentTarget)}
            onPointerLeave={hideTip}
          >
            <img src={iconSrc('cd', 16)} width={16} height={16} alt="" />
          </button>
        )}
        <button
          type="button"
          className="tray-icon tray-volume"
          aria-label="Volume"
          onClick={() => setVolumeOpen((open) => !open)}
          onPointerEnter={(event) => showTip('Volume', event.currentTarget)}
          onPointerLeave={hideTip}
        >
          <img src={iconSrc('speaker', 16)} width={16} height={16} alt="" style={{ opacity: soundOn ? 1 : 0.45 }} />
        </button>
        <button
          type="button"
          className="tray-icon tray-prank"
          aria-label={prankOn ? '恶作剧：开（点一下试试，右键关闭）' : '恶作剧：关（点击开启）'}
          onClick={() => {
            if (prankOn) (window as unknown as { __l98prank?: () => void }).__l98prank?.()
            else patchSettings(os.settings, { prank: true })
          }}
          onContextMenu={(e) => {
            e.preventDefault()
            patchSettings(os.settings, { prank: !prankOn })
          }}
          onPointerEnter={(event) => showTip(prankOn ? '点一下看看恶作剧；右键永久关闭' : '恶作剧已关闭 — 点击重新开启', event.currentTarget)}
          onPointerLeave={hideTip}
        >
          <img src={iconSrc('virus', 16)} width={16} height={16} alt="" style={{ opacity: prankOn ? 1 : 0.35 }} />
        </button>
        <span
          className="tray-clock"
          onPointerEnter={(event) => showTip(date, event.currentTarget)}
          onPointerLeave={hideTip}
          onDoubleClick={() => os.launch('datetime')}
        >
          {time}
        </span>
      </div>
      {startOpen && <StartMenu onClose={() => setStartOpen(false)} />}
      {volumeOpen && <VolumePopup onClose={() => setVolumeOpen(false)} />}
      {tip && <Tooltip text={tip.text} anchor={tip.rect} />}
      {menu && <Menu items={menu.items} x={menu.x} y={menu.y} onClose={() => setMenu(null)} />}
    </div>
  )
}
