import { useState, useEffect, useRef } from 'react'
import { useDesktop } from '../lib/desktop-context'
import { formatPlayerTime } from '../lib/ttplayer-tracks'
import { PixelSpeakerIcon } from './PixelIcons'

function formatClock(): string {
  return new Date().toLocaleTimeString('en-US', { hour12: true, hour: 'numeric', minute: '2-digit' })
}

export default function SystemTray() {
  const { player, openWindow, petVisible, togglePet } = useDesktop()

  const [time, setTime] = useState('')
  const [miniOpen, setMiniOpen] = useState(false)
  const trayRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setTime(formatClock())
    const id = setInterval(() => setTime(formatClock()), 60_000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (!miniOpen) return
    const onPointer = (event: MouseEvent) => {
      if (event.target instanceof Element && !trayRef.current?.contains(event.target)) {
        setMiniOpen(false)
      }
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMiniOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [miniOpen])

  const track = player.currentTrack
  const trackLabel = track ? `${track.artist} - ${track.title}` : '千千静听 · 2000s 怀旧歌单'
  const statusLabel = player.error
    ? player.error
    : player.buffering
      ? '正在缓冲…'
      : player.playing
        ? '正在播放'
        : player.paused
          ? '已暂停'
          : '就绪 · 点击 ▶ 播放'

  const speakerState: 'off' | 'loading' | 'playing' = player.playing
    ? 'playing'
    : player.buffering
      ? 'loading'
      : 'off'

  const modeLabel =
    player.playMode === 'shuffle' ? '🔀 随机' : player.playMode === 'list' ? '↻ 顺序' : '🔂 单曲'

  return (
    <div className="win98-systray" ref={trayRef}>
      {miniOpen && (
        <div className="win98-window win98-radio-popover" role="dialog" aria-label="千千静听迷你播放器">
          <div className="win98-titlebar">
            <span className="win98-titlebar-title">千千静听 · Mini</span>
            <button
              type="button"
              className="win98-btn win98-btn-close"
              aria-label="关闭迷你播放器"
              onClick={() => setMiniOpen(false)}
            >
              <span className="win98-caption-glyph" aria-hidden="true" />
            </button>
          </div>
          <div className="win98-radio-body">
            <div className="win98-mini-lcd">
              <div className="win98-mini-lcd-top">
                <span className="win98-mini-state">
                  <span className={`win98-radio-dot${player.playing ? ' is-live' : player.buffering ? ' is-wait' : ''}`} />
                  {statusLabel}
                </span>
                <span className="win98-mini-clock">
                  {formatPlayerTime(player.time)} / {formatPlayerTime(player.duration)}
                </span>
              </div>
              <div className="win98-mini-title" title={trackLabel}>
                ♫ {trackLabel}
              </div>
              <input
                className="win98-mini-seek"
                type="range"
                min="0"
                max={player.duration || 1}
                value={Math.min(player.time, player.duration || 1)}
                disabled={!player.duration}
                aria-label="拖动歌曲进度"
                onChange={(event) => player.seek(Number(event.target.value))}
              />
            </div>

            <div className="win98-mini-transport">
              <button
                type="button"
                className="retro-button"
                data-custom-sound
                title="上一首"
                aria-label="上一首"
                onClick={player.prev}
              >
                ⏮
              </button>
              <button
                type="button"
                className="retro-button win98-mini-play"
                data-custom-sound
                title={player.playing ? '暂停' : '播放'}
                aria-label={player.playing ? '暂停' : '播放'}
                onClick={player.togglePlay}
              >
                {player.playing ? '⏸' : '▶'}
              </button>
              <button
                type="button"
                className="retro-button"
                data-custom-sound
                title="下一首"
                aria-label="下一首"
                onClick={player.next}
              >
                ⏭
              </button>
              <button
                type="button"
                className={`retro-button win98-mini-mode${player.playMode === 'shuffle' ? ' is-selected' : ''}`}
                data-custom-sound
                title="切换播放顺序（随机 / 顺序 / 单曲）"
                aria-pressed={player.playMode === 'shuffle'}
                onClick={player.cyclePlayMode}
              >
                {modeLabel}
              </button>
            </div>

            <label className="win98-radio-vol">
              <span>Vol {Math.round(player.volume * 100)}%</span>
              <input
                type="range"
                min="0"
                max="100"
                value={Math.round(player.volume * 100)}
                aria-label="系统音量"
                onChange={(event) => player.setVolume(Number(event.target.value) / 100)}
              />
            </label>

            <div className="win98-radio-actions">
              <button
                type="button"
                className="retro-button"
                onClick={() => {
                  openWindow('player')
                  setMiniOpen(false)
                }}
              >
                打开千千静听
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="win98-tray-radio" role="group" aria-label="千千静听快捷控制">
        <button
          className={`win98-tray-btn${player.buffering ? ' win98-tray-btn--wait' : ''}`}
          type="button"
          data-custom-sound
          onClick={player.togglePlay}
          onContextMenu={(event) => {
            event.preventDefault()
            setMiniOpen((open) => !open)
          }}
          title={
            player.playing
              ? `正在播放：${trackLabel}（单击暂停 / 点 ▾ 切歌与拖动进度）`
              : `千千静听：${trackLabel}（单击播放 / 点 ▾ 打开迷你播放器）`
          }
          aria-label={player.playing ? '暂停千千静听' : '播放千千静听'}
          aria-pressed={player.playing}
        >
          <PixelSpeakerIcon state={speakerState} className="win98-tray-icon" />
        </button>
        <button
          className="win98-tray-btn win98-tray-caret"
          type="button"
          data-custom-sound
          onClick={() => setMiniOpen((open) => !open)}
          title="展开千千静听迷你控制器"
          aria-label="打开千千静听迷你控制器"
          aria-expanded={miniOpen}
        >
          ▾
        </button>
      </div>

      <button
        className={`win98-tray-btn${petVisible ? '' : ' is-dimmed'}`}
        type="button"
        data-custom-sound
        onClick={togglePet}
        title={petVisible ? 'Q宠宝贝：显示中（点击隐藏）' : 'Q宠宝贝：已隐藏（点击唤醒）'}
        aria-label={petVisible ? '隐藏桌面 Q 宠' : '显示桌面 Q 宠'}
        aria-pressed={petVisible}
      >
        <img src="/qq/img/qq-classic.png" alt="" className="win98-tray-icon" />
      </button>
      <span className="win98-systray-clock" aria-label={`Current time: ${time}`}>
        {time || '--:--'}
      </span>
    </div>
  )
}
