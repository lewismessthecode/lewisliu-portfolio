import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useStore } from 'zustand'
import { APP_MAP } from '../apps/registry'
import { registerQQEffects } from '../apps/qq/store'
import type { QQBuddyId } from '../lib/qq-bot'
import type { SiteData } from '../lib/site-types'
import type { Track } from '../lib/ttplayer-tracks'
import { useTTPlayerEngine } from '../lib/use-ttplayer-engine'
import RetroPc from './entry/RetroPc'
import { createFs, parentOf, type FsNode } from './fs/fs'
import { buildTree } from './fs/tree'
import { gridToDataUri } from './icons/pixel'
import { associationFor, OsContext, runCloseGuard, type MsgBoxOptions, type Os } from './kernel'
import { PlayerContext } from './player'
import { createSettings, hydrateSettings, PATTERNS, SCHEMES } from './settings'
import DesktopIcons from './shell/DesktopIcons'
import Pet from './shell/Pet'
import Prank from './shell/Prank'
import { SafeToTurnOff, SavingSettings, ShutdownDialog, Splash, type PowerPhase, type ShutdownChoice } from './shell/Power'
import Screensaver from './shell/Screensaver'
import Taskbar from './shell/Taskbar'
import { playCue, type Cue } from './sounds'
import { createWm } from './wm/store'
import WindowLayer from './wm/WindowLayer'

const BOOTED_KEY = 'l98.booted'
const HOME_RECT = { x: 168, y: 12, w: 820, h: 600 }

export default function LewisOS({
  data,
  showPc = false,
  startupFile,
  tracks,
  resumePages,
  children,
}: {
  readonly data: SiteData
  readonly showPc?: boolean
  readonly startupFile?: string
  readonly tracks: readonly Track[]
  readonly resumePages: { readonly en: string; readonly zh: string }
  readonly children?: ReactNode
}) {
  const [kernel] = useState(() => {
    const wm = createWm((id) => APP_MAP[id])
    const fs = createFs(buildTree(data, tracks))
    const settings = createSettings()
    // The browser showing the portfolio is open from the first (server-rendered) paint.
    wm.open('iexplore', { props: { url: 'lewis://home' }, rect: HOME_RECT })
    return { wm, fs, settings }
  })
  const settings = useStore(kernel.settings)
  const [phase, setPhase] = useState<PowerPhase | 'entry'>(showPc ? 'entry' : 'on')
  const enterDesktop = useCallback(() => setPhase('on'), [])
  const readEntryAudio = useCallback(() => kernel.settings.getState(), [kernel])
  const [saver, setSaver] = useState(false)
  const [prank, setPrank] = useState(false)
  const deskRef = useRef<HTMLDivElement>(null)
  const [desk, setDesk] = useState<HTMLDivElement | null>(null)
  const [deskHeight, setDeskHeight] = useState(700)
  const resolvers = useRef(new Map<string, (answer: string) => void>())
  const { player, audioNodes } = useTTPlayerEngine({ tracks, powerReady: phase === 'on', initialVolume: settings.volume })

  const sound = useCallback(
    (cue: Cue) => {
      const s = kernel.settings.getState()
      if (s.sound) playCue(cue, s.volume)
    },
    [kernel],
  )

  const os: Os = useMemo(() => {
    const api: Os = {
      ...kernel,
      data,
      tracks,
      resumePages,
      portfolio: children,
      apps: APP_MAP,
      launch: (appId, options) => kernel.wm.open(appId, options),
      sound,
      msgBox(options: MsgBoxOptions) {
        sound(options.icon === 'error' ? 'error' : options.icon === 'question' ? 'chord' : 'ding')
        return new Promise((resolve) => {
          const token = Math.random().toString(36).slice(2)
          resolvers.current.set(token, resolve)
          kernel.wm.open('msgbox', { title: options.title ?? 'Lewis 2000', props: { ...options, token } })
        })
      },
      openPath(path) {
        const node: FsNode | null = kernel.fs.stat(path)
        if (path === 'My Computer' || path === 'Recycle Bin' || path === 'Control Panel') {
          kernel.wm.open(path === 'Control Panel' ? 'control' : 'explorer', { key: path, props: { path } })
          return
        }
        if (!node) {
          void api.msgBox({ title: path, icon: 'error', text: `Cannot find the file '${path}' (or one of its components). Make sure the path and filename are correct and that all required libraries are available.` })
          return
        }
        if (node.type === 'dir') {
          kernel.wm.open('explorer', { key: path, props: { path } })
          return
        }
        if (node.app) {
          const props = { ...node.props, nonce: Date.now() }
          if (node.app === 'explorer') {
            const target = String(node.props?.path ?? parentOf(path))
            kernel.wm.open('explorer', { key: target, props: { path: target } })
          } else kernel.wm.open(node.app, { props })
          return
        }
        const app = associationFor(node.name)
        if (app === 'notepad') kernel.wm.open('notepad', { key: path.toLowerCase(), props: { path } })
        else if (app) kernel.wm.open(app, { props: { path, nonce: Date.now() } })
        else
          void api.msgBox({
            title: 'Open With',
            icon: 'info',
            text: `Lewis 2000 doesn't know which program to use to open '${node.name}'.`,
          })
      },
      requestShutdown: () => setPhase('confirm'),
      showRun: () => {
        const d = kernel.wm.getState().desk
        kernel.wm.open('run', { rect: { x: 4, y: d.h - 190 } })
      },
    }
    return api
  }, [kernel, data, tracks, resumePages, children, sound])

  // MsgBox apps resolve their promise through this global hook; __l98 is a debugging handle.
  useEffect(() => {
    ;(window as unknown as { __l98?: Os }).__l98 = os
    ;(window as unknown as { __l98prank?: () => void }).__l98prank = () => setPrank(true)
    ;(window as unknown as { __l98Resolve?: (token: string, answer: string) => void }).__l98Resolve = (token, answer) => {
      resolvers.current.get(token)?.(answer)
      resolvers.current.delete(token)
    }
  }, [os])

  // First visit of the session boots through BIOS + splash.
  useEffect(() => {
    hydrateSettings(kernel.settings)
    kernel.fs.hydrate()
    let booted = false
    try {
      booted = sessionStorage.getItem(BOOTED_KEY) === '1'
    } catch {
      /* ignore */
    }
    // Count the visit (the prank fires on every 5th one, at most once per session).
    const st = kernel.settings.getState()
    kernel.settings.setState({ prankVisits: (st.prankVisits ?? 0) + 1 })
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!showPc && !booted && !reduced) setPhase('splash')
    document.documentElement.removeAttribute('data-boot')
  }, [kernel, showPc])

  useEffect(() => {
    if (phase !== 'on') return
    try {
      sessionStorage.setItem(BOOTED_KEY, '1')
    } catch {
      /* ignore */
    }
    const params = new URLSearchParams(window.location.search)
    const cmd = params.get('cmd')
    if (cmd || window.location.pathname.replace(/\/$/, '') === '/terminal') kernel.wm.open('dos', { props: { cmd } })
  }, [phase, kernel])

  // Desktop size → window manager.
  useEffect(() => {
    const el = deskRef.current
    if (!el) return
    setDesk(el)
    const ro = new ResizeObserver(() => {
      kernel.wm.setDesk(el.clientWidth, el.clientHeight)
      setDeskHeight(el.clientHeight)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [kernel])

  // QQ side effects.
  useEffect(() => {
    const chatFor = (id: QQBuddyId) => kernel.wm.findByApp('qqchat').find((w) => w.props.key === id)
    registerQQEffects({
      sound: (kind) => {
        if (!kernel.settings.getState().sound) return
        const audio = new Audio(kind === 'system' ? '/qq/sound/system.mp3' : '/qq/sound/msg.mp3')
        audio.volume = kernel.settings.getState().volume * 0.6
        void audio.play().catch(() => undefined)
      },
      openChat: (id) => kernel.wm.open('qqchat', { key: id, props: { buddy: id } }),
      isChatOpen: (id) => {
        const w = chatFor(id)
        return Boolean(w && w.state !== 'minimized')
      },
      shakeChat: (id) => {
        const w = chatFor(id)
        if (w) kernel.wm.shake(w.id)
      },
    })
  }, [kernel])

  // The 2000s "virus" prank: every fifth visit, once per session, a few seconds after boot.
  useEffect(() => {
    if (phase !== 'on') return
    const s = kernel.settings.getState()
    if (!s.prank) return
    try {
      if (sessionStorage.getItem('l98.prankSeen') === '1') return
      sessionStorage.setItem('l98.prankSeen', '1')
    } catch {
      /* ignore */
    }
    // Roughly one visit in three (still at most once per session).
    if ((s.prankVisits ?? 0) % 5 !== 0 && Math.random() > 0.33) return
    const timer = window.setTimeout(() => setPrank(true), 4200)
    return () => window.clearTimeout(timer)
  }, [phase, kernel])

  // Screen saver idle timer.
  useEffect(() => {
    if (settings.screensaver === 'none' || phase !== 'on') return
    let timer = 0
    const reset = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setSaver(true), settings.screensaverMinutes * 60_000)
    }
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const
    for (const e of events) window.addEventListener(e, reset, { passive: true })
    reset()
    return () => {
      window.clearTimeout(timer)
      for (const e of events) window.removeEventListener(e, reset)
    }
  }, [settings.screensaver, settings.screensaverMinutes, phase])

  // Keyboard shortcuts stay inside the simulated desktop.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (phase !== 'on' || event.defaultPrevented || event.isComposing || event.repeat || prank || saver) return
      if (event.ctrlKey && !event.altKey && event.key === 'F6') {
        event.preventDefault()
        const target = kernel.wm.cycle(event.shiftKey)
        if (target) requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-win-id="${target}"]`)?.focus({preventScroll:true}))
      } else if (event.altKey && event.key === 'F4') {
        event.preventDefault()
        const active = kernel.wm.getState().active
        if (!active) setPhase('confirm')
        else if (runCloseGuard(active)) kernel.wm.close(active)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [kernel, phase, prank, saver])

  const schemeVars = SCHEMES[settings.scheme]?.vars ?? {}
  const pattern = PATTERNS[settings.pattern]
  const deskStyle: CSSProperties = {
    backgroundColor: 'var(--desktop)',
    backgroundImage: pattern ? `url("${gridToDataUri(pattern.map((row) => row.replace(/1/g, 'k').replace(/0/g, '.')))}")` : undefined,
    backgroundSize: pattern ? '8px 8px' : undefined,
  }

  const [pendingChoice, setPendingChoice] = useState<ShutdownChoice>('shutdown')

  const powerOn = () => {
    kernel.wm.closeAll()
    kernel.wm.open('iexplore', { props: { url: 'lewis://home' }, rect: HOME_RECT })
    setPhase('splash')
  }

  const finishShutdown = () => {
    if (pendingChoice === 'restart') powerOn()
    else if (pendingChoice === 'logoff') {
      kernel.wm.closeAll()
      kernel.wm.open('iexplore', { props: { url: 'lewis://home' }, rect: HOME_RECT })
      setPhase('on')
      sound('startup')
    } else setPhase('off')
  }

  return (
    <OsContext.Provider value={os}>
      <PlayerContext.Provider value={player}>
        <div className="l98" style={schemeVars as CSSProperties}>
          {audioNodes}
          <div style={{ display: 'contents' }} inert={phase === 'entry'}>
            <div className="desk" ref={deskRef} style={deskStyle} data-wallpaper={settings.wallpaper} data-mode={settings.wallpaperMode}>
              {settings.wallpaper !== 'none' && <div className={`wallpaper wp-${settings.wallpaper}`} aria-hidden="true" />}
              <DesktopIcons height={deskHeight} />
              <WindowLayer desk={desk} />
              {settings.pet && <Pet />}
            </div>
            <Taskbar />
          </div>
          {phase === 'entry' && <RetroPc onEnter={enterDesktop} getAudio={readEntryAudio} startupFile={startupFile} />}
          {phase === 'splash' && (
            <Splash onDone={() => setPhase('on')} />
          )}
          {phase === 'confirm' && (
            <ShutdownDialog
              onCancel={() => setPhase('on')}
              onChoose={(choice) => {
                player.stop()
                if (choice === 'dos') {
                  kernel.wm.closeAll()
                  setPhase('on')
                  kernel.wm.open('dos', { props: { fullscreen: true } })
                  const id = kernel.wm.findByApp('dos')[0]?.id
                  if (id && kernel.wm.getState().windows[id].state !== 'maximized') kernel.wm.toggleMaximize(id)
                  return
                }
                setPendingChoice(choice)
                setPhase('saving')
              }}
            />
          )}
          {phase === 'saving' && <SavingSettings onDone={finishShutdown} text={pendingChoice === 'logoff' ? 'Logging off...' : 'Saving your settings...'} />}
          {phase === 'off' && <SafeToTurnOff onPower={powerOn} />}
          {prank && <Prank onExit={() => setPrank(false)} />}
          {saver && settings.screensaver !== 'none' && <Screensaver kind={settings.screensaver} onExit={() => setSaver(false)} />}
        </div>
      </PlayerContext.Provider>
    </OsContext.Provider>
  )
}
