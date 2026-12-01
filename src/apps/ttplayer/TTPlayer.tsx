import { useEffect, useRef, useState } from 'react'
import { formatPlayerTime } from '../../lib/ttplayer-tracks'
import { useOs, type AppProps } from '../../os/kernel'
import { usePlayer } from '../../os/player'
import './ttplayer.css'

const MODE_LABEL = { shuffle: '随机', list: '顺序', single: '单曲' } as const

/** 千千静听-style skin: brushed-silver main panel with an LCD, attached playlist panel. */
export default function TTPlayer({ win }: AppProps) {
  const os = useOs()
  const p = usePlayer()
  const fileRef = useRef<HTMLInputElement>(null)
  const [bars, setBars] = useState<number[]>(() => Array(18).fill(0))
  const [showList, setShowList] = useState(true)

  useEffect(() => {
    if (!p.playing) {
      setBars(Array(18).fill(0))
      return
    }
    const id = window.setInterval(() => setBars((prev) => prev.map((v, i) => Math.max(1, Math.min(14, Math.round(v * 0.5 + Math.random() * (14 - i * 0.4)))))), 90)
    return () => window.clearInterval(id)
  }, [p.playing])

  // Opening an .mp3 from the file system plays it.
  useEffect(() => {
    const url = win.props.url
    if (typeof url !== 'string') return
    const index = p.playlist.findIndex((t) => t.url === url)
    if (index >= 0) p.selectTrack(index, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.props.nonce])

  const track = p.currentTrack
  const title = track ? `${track.artist ? `${track.artist} - ` : ''}${track.title}` : '千千静听 - 音乐让生活更美好'
  const status = p.buffering ? '缓冲' : p.playing ? '播放' : p.paused ? '暂停' : '停止'

  return (
    <div className="tt">
      <div className="tt-main">
        <div className="tt-title" data-drag>
          <span className="tt-logo" aria-hidden="true">♪</span>
          <span data-drag>千千静听</span>
          <button type="button" className="tt-mini" aria-label="Minimize" onClick={() => os.wm.minimize(win.id)}>_</button>
          <button type="button" className="tt-mini" aria-label="Close" onClick={() => os.wm.close(win.id)}>×</button>
        </div>
        <div className="tt-lcd" data-drag>
          <div className="tt-lcd-left">
            <span className="tt-status">{status}</span>
            <span className="tt-time">{formatPlayerTime(p.time)}</span>
            <div className="tt-spectrum" aria-hidden="true">
              {bars.map((h, i) => (
                <i key={i} style={{ height: h * 2 }} />
              ))}
            </div>
          </div>
          <div className="tt-lcd-right">
            <div className="tt-marquee">
              <span className={title.length > 22 ? 'is-scrolling' : undefined}>{title}</span>
            </div>
            <span className="tt-meta">{track?.era ?? (track?.url ? 'MP3 128kbps 44kHz' : 'YouTube 流媒体')}</span>
            <span className="tt-meta">{formatPlayerTime(p.duration)} · {MODE_LABEL[p.playMode]}</span>
          </div>
        </div>
        {p.error && <div className="tt-error">{p.error}</div>}
        <input
          className="tt-seek"
          type="range"
          min={0}
          max={Math.max(1, Math.round(p.duration))}
          value={Math.round(p.time)}
          aria-label="播放进度"
          onChange={(e) => p.seek(Number(e.target.value))}
        />
        <div className="tt-controls">
          <button type="button" aria-label="上一首" onClick={p.prev}>⏮</button>
          <button type="button" aria-label={p.playing ? '暂停' : '播放'} className="tt-play" onClick={p.togglePlay}>
            {p.playing ? '❚❚' : '▶'}
          </button>
          <button type="button" aria-label="停止" onClick={p.stop}>■</button>
          <button type="button" aria-label="下一首" onClick={p.next}>⏭</button>
          <button type="button" className="tt-small" title="播放模式" onClick={p.cyclePlayMode}>{MODE_LABEL[p.playMode]}</button>
          <button type="button" className={`tt-small${showList ? ' is-on' : ''}`} title="播放列表" onClick={() => setShowList(!showList)}>列表</button>
          <input className="tt-vol" type="range" min={0} max={100} value={Math.round(p.volume * 100)} aria-label="音量" onChange={(e) => p.setVolume(Number(e.target.value) / 100)} />
        </div>
      </div>
      {showList && (
        <div className="tt-list">
          <div className="tt-list-head" data-drag>
            <span data-drag>播放列表 · {p.playlist.length} 首</span>
            <button type="button" className="tt-small" onClick={() => fileRef.current?.click()}>+ 添加</button>
            <input ref={fileRef} type="file" accept="audio/*" multiple hidden onChange={(e) => p.importFiles(e.target.files)} />
          </div>
          <ol className="tt-tracks">
            {p.playlist.map((t, i) => (
              <li
                key={`${t.title}-${i}`}
                className={i === p.selectedIndex ? 'is-current' : undefined}
                onDoubleClick={() => p.selectTrack(i, true)}
                onClick={(e) => e.detail === 1 && (e.nativeEvent as PointerEvent).pointerType === 'touch' && p.selectTrack(i, true)}
              >
                <span className="tt-n">{String(i + 1).padStart(2, '0')}.</span>
                <span className="tt-name">
                  {t.artist ? `${t.artist} - ` : ''}
                  {t.title}
                </span>
                <span className="tt-era">{t.era ?? '本地'}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
