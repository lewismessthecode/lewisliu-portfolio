import { useRef, useState } from 'react'
import { useDesktop } from '../lib/desktop-context'
import { formatPlayerTime, type TTTrackItem } from '../lib/ttplayer-tracks'

export type { Track } from '../lib/ttplayer-tracks'

type Lang = 'zh' | 'en'

const copy = {
  zh: {
    playing: '▶ 播放中',
    paused: '❚❚ 已暂停',
    stopped: '■ 已停止',
    loading: '◌ 缓冲中…',
    volume: '音量',
    localFormat: '本地音频',
    streamFormat: '千禧怀旧曲库',
    seekLabel: '播放进度',
    prev: '上一首',
    play: '播放',
    pause: '暂停',
    stop: '停止',
    next: '下一首',
    volLabel: '音量',
    playlistTitle: '播放列表 · 2000s 经典',
    add: '添加',
    listTag: '首经典',
    addAria: '添加本地音乐',
    localTag: '本地',
    streamTag: 'Y2K',
    statusReadyStream: '双击曲目或点 ▶ 播放 · 同步右下角控制',
    statusReadyLocal: '双击曲目或点击 ▶ 播放本地音频',
    statusBuffering: '正在缓冲音频…',
    lyricsTitle: '歌词秀',
    lyricsClose: '关闭歌词秀',
    lyricsEmpty: '暂无同步歌词。',
    langLabel: 'EN',
    modeShuffle: '随机',
    modeList: '顺序',
    modeSingle: '单曲',
    modeTitle: '切换播放模式（随机 / 顺序 / 单曲循环）',
  },
  en: {
    playing: '▶ Playing',
    paused: '❚❚ Paused',
    stopped: '■ Stopped',
    loading: '◌ Buffering…',
    volume: 'Vol',
    localFormat: 'Local Audio',
    streamFormat: '2000s Classics',
    seekLabel: 'Seek progress',
    prev: 'Previous',
    play: 'Play',
    pause: 'Pause',
    stop: 'Stop',
    next: 'Next',
    volLabel: 'Volume',
    playlistTitle: 'Playlist · 2000s Hits',
    add: 'Add',
    listTag: 'Classics',
    addAria: 'Add local audio files',
    localTag: 'FILE',
    streamTag: 'Y2K',
    statusReadyStream: 'Double-click track or press ▶ (synced with tray mini-player)',
    statusReadyLocal: 'Double-click a track or press ▶ to play local audio',
    statusBuffering: 'Buffering audio…',
    lyricsTitle: 'Lyrics',
    lyricsClose: 'Close lyrics',
    lyricsEmpty: 'No synced LRC lyrics loaded for this track.',
    langLabel: '中文',
    modeShuffle: 'Shuffle',
    modeList: 'Order',
    modeSingle: 'Loop 1',
    modeTitle: 'Switch play mode (Shuffle / Order / Single)',
  },
} as const

export default function MediaPlayer() {
  const { player } = useDesktop()
  const [lang, setLang] = useState<Lang>('zh')
  const [showLyrics, setShowLyrics] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  const t = copy[lang]
  const current = player.currentTrack
  const selectedUrl = current?.url
  const canPlay = Boolean(selectedUrl || current?.youtubeId)

  const displayTitle = (song: TTTrackItem | undefined) =>
    !song ? '' : lang === 'en' && song.titleEn ? song.titleEn : song.title
  const displayArtist = (song: TTTrackItem | undefined) =>
    !song ? '' : lang === 'en' && song.artistEn ? song.artistEn : song.artist

  const modeLabel =
    player.playMode === 'shuffle'
      ? `🔀 ${t.modeShuffle}`
      : player.playMode === 'list'
        ? `↻ ${t.modeList}`
        : `🔂 ${t.modeSingle}`

  const statusText = player.buffering
    ? t.loading
    : player.playing
      ? t.playing
      : player.paused
        ? t.paused
        : t.stopped

  return (
    <div className="tt-player">
      <div className="tt-main">
        <div className="tt-screen">
          <div className="tt-screen-top">
            <strong>{formatPlayerTime(player.time)}</strong>
            <div>
              <span>{statusText}</span>
              <span>
                {t.volume} {Math.round(player.volume * 100)}%
              </span>
            </div>
            <button
              className="tt-lang-chip"
              type="button"
              onClick={() => setLang((prev) => (prev === 'zh' ? 'en' : 'zh'))}
              aria-label={lang === 'zh' ? 'Switch player language to English' : '切换播放器语言为中文'}
            >
              {t.langLabel}
            </button>
          </div>
          <div className="tt-now">
            {displayArtist(current)}
            {current?.title ? ` - ${displayTitle(current)}` : ''}
          </div>
          <div className="tt-format">
            {selectedUrl ? t.localFormat : current?.era || t.streamFormat} · {formatPlayerTime(player.duration)}
          </div>
        </div>

        <div className="tt-timeline">
          <input
            type="range"
            min="0"
            max={player.duration || 1}
            value={Math.min(player.time, player.duration || 1)}
            disabled={!canPlay || !player.duration}
            aria-label={t.seekLabel}
            onChange={(event) => player.seek(Number(event.target.value))}
          />
          <button
            className="tt-chip"
            type="button"
            title={t.modeTitle}
            aria-pressed={player.playMode === 'shuffle'}
            onClick={player.cyclePlayMode}
          >
            {modeLabel}
          </button>
          <button
            className="tt-chip"
            type="button"
            aria-pressed={showLyrics}
            onClick={() => setShowLyrics((show) => !show)}
          >
            LRC
          </button>
        </div>

        <div className="tt-controls">
          <button type="button" title={t.prev} aria-label={t.prev} onClick={player.prev}>
            ◀◀
          </button>
          <button
            type="button"
            title={player.playing ? t.pause : t.play}
            aria-label={player.playing ? t.pause : t.play}
            disabled={!canPlay}
            onClick={player.togglePlay}
          >
            {player.playing ? 'Ⅱ' : '▶'}
          </button>
          <button
            type="button"
            title={t.stop}
            aria-label={t.stop}
            disabled={!canPlay}
            onClick={player.stop}
          >
            ■
          </button>
          <button type="button" title={t.next} aria-label={t.next} onClick={player.next}>
            ▶▶
          </button>
          <label className="tt-volume">
            ♫{' '}
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={player.volume}
              aria-label={t.volLabel}
              onChange={(event) => player.setVolume(Number(event.target.value))}
            />
          </label>
        </div>
      </div>

      <div className="tt-panel-title">{t.playlistTitle}</div>
      <div className="tt-list-toolbar">
        <button type="button" onClick={() => fileInput.current?.click()}>
          {t.add}
        </button>
        <span>
          {player.playlist.length} {t.listTag}
        </span>
      </div>
      <input
        ref={fileInput}
        className="tt-file-input"
        type="file"
        accept="audio/*"
        multiple
        aria-label={t.addAria}
        onChange={(event) => {
          player.importFiles(event.currentTarget.files)
          event.currentTarget.value = ''
        }}
      />

      <ol className="tt-list" aria-label={t.playlistTitle}>
        {player.playlist.map((item, index) => (
          <li key={`${index}:${item.title}`}>
            <button
              type="button"
              aria-pressed={player.selectedIndex === index}
              onClick={() => player.selectTrack(index)}
              onDoubleClick={() => player.selectTrack(index, true)}
            >
              <span>
                <i>{index + 1}.</i> {displayArtist(item)}
                {item.title ? ` - ${displayTitle(item)}` : ''}
              </span>
              <small>{item.url ? t.localTag : item.era || t.streamTag}</small>
            </button>
          </li>
        ))}
      </ol>

      <div className="tt-status" role="status">
        {player.error ||
          (player.buffering ? t.statusBuffering : selectedUrl ? t.statusReadyLocal : t.statusReadyStream)}
      </div>

      {showLyrics && (
        <section className="tt-lyrics" aria-label={t.lyricsTitle}>
          <div className="tt-panel-title">
            {t.lyricsTitle}{' '}
            <button type="button" onClick={() => setShowLyrics(false)} aria-label={t.lyricsClose}>
              ×
            </button>
          </div>
          <p>{t.lyricsEmpty}</p>
        </section>
      )}
    </div>
  )
}
