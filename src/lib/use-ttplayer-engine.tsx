import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loadYouTubeAPI, type YTPlayerInstance } from './youtube-audio'
import { buildMergedPlaylist, pickNextTrackIndex, type PlayMode, type Track } from './ttplayer-tracks'
import type { DesktopPlayerState } from './desktop-context'

const PLAYER_PREF_KEY = 'desktop-ttplayer-auto'
const MAX_CONSECUTIVE_STREAM_ERRORS = 4

export function useTTPlayerEngine({
  tracks,
  powerReady,
  initialVolume = 0.28,
}: {
  readonly tracks: readonly Track[]
  readonly powerReady: boolean
  readonly initialVolume?: number
}): {
  readonly player: DesktopPlayerState
  readonly audioNodes: React.ReactNode
} {
  const [localFiles, setLocalFiles] = useState<readonly Track[]>([])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const [buffering, setBuffering] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolumeState] = useState(initialVolume)
  const [playMode, setPlayMode] = useState<PlayMode>('shuffle')
  const [error, setError] = useState('')
  const [autoPref, setAutoPref] = useState(true)

  const audioRef = useRef<HTMLAudioElement>(null)
  const ytHostRef = useRef<HTMLDivElement>(null)
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null)
  const ytReadyRef = useRef(false)
  const pendingYtPlayRef = useRef<{ videoId: string; autoplay: boolean } | null>(null)
  const localUrlsRef = useRef<string[]>([])
  const playLocalNextRef = useRef(false)
  const selectedRef = useRef(selectedIndex)
  const playModeRef = useRef(playMode)
  const volumeRef = useRef(volume)
  const playedHistoryRef = useRef<number[]>([])
  const historyNavRef = useRef<number[]>([])
  const consecutiveErrorsRef = useRef(0)
  const seekGuardUntilRef = useRef(0)
  const hasInteractedTrackRef = useRef(false)
  const autoUnlockedRef = useRef(false)
  const selectTrackRef = useRef<(index: number, autoplay?: boolean, pushHistory?: boolean) => void>(() => {})

  selectedRef.current = selectedIndex
  playModeRef.current = playMode
  volumeRef.current = volume

  const playlist = useMemo(() => buildMergedPlaylist(tracks, localFiles), [tracks, localFiles])
  const playlistRef = useRef(playlist)
  playlistRef.current = playlist

  const currentTrack = playlist[selectedIndex] ?? playlist[0]
  const selectedUrl = currentTrack?.url
  const selectedYoutubeId = selectedUrl ? undefined : currentTrack?.youtubeId

  useEffect(() => {
    try {
      setAutoPref(localStorage.getItem(PLAYER_PREF_KEY) !== 'off')
    } catch {
      /* ignore */
    }
    if (playlistRef.current.length > 1) {
      setSelectedIndex(Math.floor(Math.random() * playlistRef.current.length))
    }
    return () => {
      for (const url of localUrlsRef.current) URL.revokeObjectURL(url)
      ytPlayerRef.current?.destroy()
      ytPlayerRef.current = null
    }
  }, [])

  const setVolume = useCallback((nextVolume: number) => {
    const clamped = Math.max(0, Math.min(1, nextVolume))
    setVolumeState(clamped)
    if (audioRef.current) audioRef.current.volume = clamped
    if (ytReadyRef.current && ytPlayerRef.current) {
      try {
        ytPlayerRef.current.setVolume(Math.round(clamped * 100))
      } catch {
        // ignore
      }
    }
  }, [])

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume
  }, [volume, selectedUrl])

  useEffect(() => {
    if (!playing || !selectedYoutubeId) return
    const timer = window.setInterval(() => {
      const player = ytPlayerRef.current
      if (!player || !ytReadyRef.current) return
      try {
        if (Date.now() > seekGuardUntilRef.current) {
          const cur = player.getCurrentTime()
          if (Number.isFinite(cur)) setTime(cur)
        }
        const dur = player.getDuration()
        if (Number.isFinite(dur) && dur > 0) setDuration(dur)
      } catch {
        // ignore
      }
    }, 350)
    return () => window.clearInterval(timer)
  }, [playing, selectedYoutubeId])

  const advanceNextRef = useRef<() => void>(() => {})

  const ensureYouTubePlayer = useCallback((videoId: string, autoplay: boolean) => {
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.setVolume(Math.round(volumeRef.current * 100))
        if (autoplay) {
          setBuffering(true)
          ytPlayerRef.current.loadVideoById(videoId)
        } else {
          ytPlayerRef.current.cueVideoById(videoId)
        }
      } catch {
        setError('当前网络无法加载在线音频')
      }
      return
    }

    pendingYtPlayRef.current = { videoId, autoplay }
    if (ytPlayerRef.current) return

    void loadYouTubeAPI()
      .then((YT) => {
        if (!ytHostRef.current || ytPlayerRef.current) return
        const host = document.createElement('div')
        ytHostRef.current.appendChild(host)
        const pending = pendingYtPlayRef.current
        ytPlayerRef.current = new YT.Player(host, {
          width: 1,
          height: 1,
          videoId: pending?.videoId ?? videoId,
          playerVars: {
            autoplay: pending?.autoplay ? 1 : 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
          },
          events: {
            onReady: () => {
              ytReadyRef.current = true
              const p = ytPlayerRef.current
              const latest = pendingYtPlayRef.current
              if (!p || !latest) return
              p.setVolume(Math.round(volumeRef.current * 100))
              if (latest.autoplay) {
                setBuffering(true)
                p.loadVideoById(latest.videoId)
              } else {
                p.cueVideoById(latest.videoId)
              }
            },
            onStateChange: (event) => {
              const state = event.data
              if (state === 1) {
                consecutiveErrorsRef.current = 0
                setBuffering(false)
                setPlaying(true)
                setPaused(false)
                setError('')
                const dur = ytPlayerRef.current?.getDuration() ?? 0
                if (Number.isFinite(dur) && dur > 0) setDuration(dur)
              } else if (state === 2) {
                setBuffering(false)
                setPlaying(false)
                setPaused(true)
              } else if (state === 3) {
                setBuffering(true)
              } else if (state === 0) {
                setBuffering(false)
                setPlaying(false)
                setPaused(false)
                advanceNextRef.current()
              }
            },
            onError: () => {
              setBuffering(false)
              setPlaying(false)
              consecutiveErrorsRef.current += 1
              if (consecutiveErrorsRef.current < MAX_CONSECUTIVE_STREAM_ERRORS && playlistRef.current.length > 1) {
                setError('该音源受限，已自动切换下一首')
                advanceNextRef.current()
              } else {
                setError('在线音源受限，可在千千静听点击“添加”播放本地音乐')
              }
            },
          },
        })
      })
      .catch(() => {
        setBuffering(false)
        setError('无法连接音乐引擎')
      })
  }, [])

  const selectTrack = useCallback(
    (index: number, autoplay = false, pushHistory = true) => {
      const list = playlistRef.current
      const target = list[index]
      if (!target) return

      hasInteractedTrackRef.current = true
      if (pushHistory && index !== selectedRef.current) {
        historyNavRef.current = [...historyNavRef.current.slice(-24), selectedRef.current]
      }
      if (!playedHistoryRef.current.includes(index)) {
        playedHistoryRef.current = [...playedHistoryRef.current, index]
        if (playedHistoryRef.current.length >= list.length) {
          playedHistoryRef.current = [index]
        }
      }

      if (audioRef.current && !audioRef.current.paused) audioRef.current.pause()
      if (ytReadyRef.current && ytPlayerRef.current && index !== selectedRef.current) {
        try {
          ytPlayerRef.current.stopVideo()
        } catch {
          // ignore
        }
      }

      if (index === selectedRef.current && autoplay) {
        if (target.url && audioRef.current) {
          void audioRef.current.play().catch(() => setError('无法播放本地音频'))
        } else if (target.youtubeId) {
          ensureYouTubePlayer(target.youtubeId, true)
        }
        return
      }

      playLocalNextRef.current = autoplay && Boolean(target.url)
      setSelectedIndex(index)
      setPlaying(false)
      setPaused(false)
      setBuffering(autoplay && !target.url && Boolean(target.youtubeId))
      setTime(0)
      setDuration(0)
      setError('')

      if (autoplay) {
        try {
          localStorage.setItem(PLAYER_PREF_KEY, 'on')
        } catch {
          /* ignore */
        }
      }

      if (!target.url && target.youtubeId && autoplay) {
        ensureYouTubePlayer(target.youtubeId, true)
      }
    },
    [ensureYouTubePlayer],
  )

  selectTrackRef.current = selectTrack

  const next = useCallback(() => {
    const list = playlistRef.current
    if (!list.length) return
    const nextIdx = pickNextTrackIndex(
      selectedRef.current,
      list.length,
      playModeRef.current,
      playedHistoryRef.current,
    )
    selectTrack(nextIdx, true, true)
  }, [selectTrack])

  advanceNextRef.current = next

  const prev = useCallback(() => {
    const list = playlistRef.current
    if (!list.length) return
    const stack = historyNavRef.current
    if (playModeRef.current === 'shuffle' && stack.length > 0) {
      const prevIdx = stack[stack.length - 1]
      historyNavRef.current = stack.slice(0, -1)
      selectTrack(prevIdx, true, false)
      return
    }
    selectTrack((selectedRef.current - 1 + list.length) % list.length, true, false)
  }, [selectTrack])

  useEffect(() => {
    if (!playLocalNextRef.current || !audioRef.current || !selectedUrl) return
    playLocalNextRef.current = false
    void audioRef.current.play().catch(() => setError('无法播放本地音频'))
  }, [selectedIndex, selectedUrl])

  const togglePlay = useCallback(() => {
    autoUnlockedRef.current = true
    const track = playlistRef.current[selectedRef.current] ?? playlistRef.current[0]
    if (!track) return

    const url = track.url
    const ytId = url ? undefined : track.youtubeId

    if (url && audioRef.current) {
      const shouldPlay = audioRef.current.paused
      try {
        localStorage.setItem(PLAYER_PREF_KEY, shouldPlay ? 'on' : 'off')
      } catch {
        /* ignore */
      }
      if (shouldPlay) void audioRef.current.play().catch(() => setError('无法播放本地音频'))
      else audioRef.current.pause()
      return
    }

    if (ytId) {
      if ((playing || buffering) && ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.pauseVideo()
          setBuffering(false)
          setPlaying(false)
          setPaused(true)
          localStorage.setItem(PLAYER_PREF_KEY, 'off')
        } catch {
          // ignore
        }
      } else if (paused && ytPlayerRef.current && ytReadyRef.current) {
        try {
          localStorage.setItem(PLAYER_PREF_KEY, 'on')
        } catch {
          /* ignore */
        }
        ytPlayerRef.current.playVideo()
      } else {
        try {
          localStorage.setItem(PLAYER_PREF_KEY, 'on')
        } catch {
          /* ignore */
        }
        hasInteractedTrackRef.current = true
        ensureYouTubePlayer(ytId, true)
      }
    }
  }, [playing, buffering, paused, ensureYouTubePlayer])

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.stopVideo()
      } catch {
        // ignore
      }
    }
    setPlaying(false)
    setPaused(false)
    setBuffering(false)
    setTime(0)
    try {
      localStorage.setItem(PLAYER_PREF_KEY, 'off')
    } catch {
      /* ignore */
    }
  }, [])

  const seek = useCallback((nextTime: number) => {
    seekGuardUntilRef.current = Date.now() + 900
    setTime(nextTime)
    const track = playlistRef.current[selectedRef.current]
    if (track?.url && audioRef.current) {
      audioRef.current.currentTime = nextTime
    } else if (!track?.url && track?.youtubeId && ytPlayerRef.current && ytReadyRef.current) {
      ytPlayerRef.current.seekTo(nextTime, true)
    }
  }, [])

  const cyclePlayMode = useCallback(() => {
    setPlayMode((prev) => (prev === 'shuffle' ? 'list' : prev === 'list' ? 'single' : 'shuffle'))
  }, [])

  const importFiles = useCallback((files: FileList | null) => {
    if (!files?.length) return
    const imported = Array.from(files).map((file) => {
      const url = URL.createObjectURL(file)
      localUrlsRef.current.push(url)
      const label = file.name.replace(/\.[^.]+$/, '')
      const parts = label.split(' - ')
      return {
        title: parts.length > 1 ? parts.slice(1).join(' - ') : label,
        artist: parts.length > 1 ? parts[0] : '',
        url,
      }
    })
    setLocalFiles((previous) => [...imported, ...previous])
    setError('')
  }, [])

  // Auto-start gentle Y2K TTPlayer playback on first desktop gesture outside tray player controls
  useEffect(() => {
    if (!autoPref || autoUnlockedRef.current || !powerReady) return
    const unlock = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('.win98-tray-radio, .win98-radio-popover')) {
        autoUnlockedRef.current = true
        return
      }
      if (autoUnlockedRef.current) return
      autoUnlockedRef.current = true
      const track = playlistRef.current[selectedRef.current]
      if (track && !track.url && track.youtubeId) {
        ensureYouTubePlayer(track.youtubeId, true)
      }
    }
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true })
    window.addEventListener('keydown', unlock, { capture: true })
    return () => {
      window.removeEventListener('pointerdown', unlock, { capture: true })
      window.removeEventListener('keydown', unlock, { capture: true })
    }
  }, [autoPref, powerReady, ensureYouTubePlayer])

  useEffect(() => {
    if (!powerReady && (playing || buffering)) {
      stop()
    }
  }, [powerReady, playing, buffering, stop])

  const player = useMemo<DesktopPlayerState>(
    () => ({
      playlist,
      selectedIndex,
      currentTrack,
      playing,
      paused,
      buffering,
      time,
      duration,
      volume,
      playMode,
      error,
      togglePlay,
      stop,
      prev,
      next,
      selectTrack: (idx: number, autoplay = false) => selectTrack(idx, autoplay, true),
      seek,
      setVolume,
      cyclePlayMode,
      importFiles,
    }),
    [
      playlist,
      selectedIndex,
      currentTrack,
      playing,
      paused,
      buffering,
      time,
      duration,
      volume,
      playMode,
      error,
      togglePlay,
      stop,
      prev,
      next,
      selectTrack,
      seek,
      setVolume,
      cyclePlayMode,
      importFiles,
    ],
  )

  const audioNodes = (
    <>
      <div
        ref={ytHostRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: -9999,
          bottom: 0,
          width: 1,
          height: 1,
          opacity: 0.001,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      />
      {selectedUrl && (
        <audio
          ref={audioRef}
          src={selectedUrl}
          preload="metadata"
          onTimeUpdate={(event) => {
            if (Date.now() > seekGuardUntilRef.current) {
              setTime(event.currentTarget.currentTime)
            }
          }}
          onDurationChange={(event) =>
            setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)
          }
          onPlay={() => {
            setPlaying(true)
            setPaused(false)
            setBuffering(false)
          }}
          onPause={() => {
            setPlaying(false)
            setPaused(true)
          }}
          onEnded={() => next()}
          onError={() => setError('无法播放此本地音频文件')}
        />
      )}
    </>
  )

  return { player, audioNodes }
}
