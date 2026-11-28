import { lazy, Suspense, useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { ReactNode, MouseEvent } from 'react'
import type { TerminalEngine } from '../lib/terminal-engine'
import type { Track } from '../lib/ttplayer-tracks'
import type { SiteData } from '../lib/commands'
import { DesktopProvider, type WindowId } from '../lib/desktop-context'
import { cascadeCountStyle } from '../lib/cascade-frame'
import { initialDesktopState, isVisible, reduceDesktop, windows as appIds } from '../lib/window-state'
import { loadSoundEnabled, playDesktopSound, saveSoundEnabled, type DesktopCue } from '../lib/desktop-sound'
import { applyBackground, DEFAULT_BACKGROUND } from '../lib/backgrounds'
import { JOTION_URL, desktopApps } from '../lib/desktop-apps'
import { useTTPlayerEngine } from '../lib/use-ttplayer-engine'
import { ControlPanel, PowerScreen, Readme, type PowerState } from './DesktopAccessories'
import TerminalCore from './TerminalCore'
import DesktopContextMenu, { type CustomDesktopItem, type DesktopMenuTarget } from './DesktopContextMenu'
import DesktopIcons from './DesktopIcons'
import MatrixWallpaper from './MatrixWallpaper'
import Taskbar from './Taskbar'
import Window from './Window'
import Resume from './Resume'
import QQPet from './QQPet'

const MediaPlayer = lazy(() => import('./MediaPlayer'))
const Minesweeper = lazy(() => import('./arcade/Minesweeper'))
const Snake = lazy(() => import('./arcade/Snake'))
const Tetris = lazy(() => import('./arcade/Tetris'))
const Explorer = lazy(() => import('./Explorer'))
const Browser = lazy(() => import('./Browser'))
const QQApp = lazy(() => import('./QQApp'))

const cascadeCount = appIds.length
const POWER_EFFECTS_KEY = 'desktop-power-effects'
const PET_PREF_KEY = 'desktop-pet'
const CUSTOM_ITEMS_KEY = 'desktop-custom-items'

export default function Desktop({
  data,
  resumePages,
  tracks,
  children,
}: {
  readonly data: SiteData
  readonly tracks: readonly Track[]
  readonly resumePages: { readonly en: string; readonly zh: string }
  readonly children: ReactNode
}) {
  const [state, dispatch] = useReducer(reduceDesktop, initialDesktopState)
  const [currentBackground, setCurrentBackground] = useState(DEFAULT_BACKGROUND)
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [petVisible, setPetVisible] = useState(true)
  const [browserTarget, setBrowserTarget] = useState<{ url: string; sequence: number } | null>(null)
  const [showingDesktop, setShowingDesktop] = useState(false)
  const [power, setPower] = useState<PowerState>('ready')
  const [powerEffects, setPowerEffects] = useState(true)
  const [customItems, setCustomItems] = useState<CustomDesktopItem[]>([])
  const [clipboardItem, setClipboardItem] = useState<CustomDesktopItem | null>(null)
  const [sortMode, setSortMode] = useState<'default' | 'name'>('default')
  const [autoArrange, setAutoArrange] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [contextMenu, setContextMenu] = useState<DesktopMenuTarget | null>(null)
  const [openNoteId, setOpenNoteId] = useState<string | null>(null)

  const engineRef = useRef<TerminalEngine | null>(null)
  const desktopRef = useRef<HTMLDivElement>(null)
  const pendingCommands = useRef<string[]>([])
  const { player, audioNodes } = useTTPlayerEngine({ tracks, powerReady: power === 'ready' })

  const sound = useCallback(
    (cue: DesktopCue) => {
      if (soundEnabled) void playDesktopSound(cue)
    },
    [soundEnabled],
  )
  const openWindow = useCallback((id: WindowId) => {
    setShowingDesktop(false)
    dispatch({ type: 'open', id })
  }, [])
  const focusWindow = useCallback((id: WindowId) => dispatch({ type: 'focus', id }), [])
  const minimizeWindow = useCallback((id: WindowId) => dispatch({ type: 'minimize', id }), [])
  const maximizeWindow = useCallback((id: WindowId) => dispatch({ type: 'maximize', id }), [])
  const closeWindow = useCallback((id: WindowId) => dispatch({ type: 'close', id }), [])
  const selectTask = useCallback(
    (id: WindowId) => {
      setShowingDesktop(false)
      dispatch({ type: showingDesktop ? 'open' : 'task', id })
    },
    [showingDesktop],
  )
  const toggleDesktop = useCallback(() => setShowingDesktop((visible) => !visible), [])
  const executeCommand = useCallback(
    (cmd: string) => {
      openWindow('terminal')
      if (engineRef.current) {
        engineRef.current.executeCommand(cmd)
      } else pendingCommands.current.push(cmd)
    },
    [openWindow],
  )
  const handleEngineReady = useCallback((engine: TerminalEngine) => {
    engineRef.current = engine
    for (const command of pendingCommands.current) engine.executeCommand(command)
    pendingCommands.current = []
  }, [])

  useEffect(() => {
    setSoundEnabled(loadSoundEnabled())
    try {
      setPowerEffects(localStorage.getItem(POWER_EFFECTS_KEY) !== 'off')
      setPetVisible(localStorage.getItem(PET_PREF_KEY) !== 'off')
      const raw = localStorage.getItem(CUSTOM_ITEMS_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) setCustomItems(parsed)
      }
    } catch {
      /* use default */
    }
  }, [])

  function updateCustomItems(updater: (prev: CustomDesktopItem[]) => CustomDesktopItem[]) {
    setCustomItems((prev) => {
      const next = updater(prev)
      try {
        localStorage.setItem(CUSTOM_ITEMS_KEY, JSON.stringify(next))
      } catch {
        /* ignore */
      }
      return next
    })
  }

  function nextUniqueName(base: string, items: readonly CustomDesktopItem[]): string {
    if (!items.some((item) => item.name === base)) return base
    let n = 2
    while (items.some((item) => item.name === `${base} (${n})`)) n += 1
    return `${base} (${n})`
  }

  function handleNewFolder() {
    updateCustomItems((prev) => [
      ...prev,
      { id: `item-${Date.now()}`, kind: 'folder', name: nextUniqueName('New Folder', prev), content: '' },
    ])
  }

  function handleNewText() {
    const id = `item-${Date.now()}`
    updateCustomItems((prev) => [
      ...prev,
      { id, kind: 'text', name: nextUniqueName('New Text Document.txt', prev), content: '' },
    ])
    setOpenNoteId(id)
  }

  function handlePasteItem() {
    if (!clipboardItem) return
    updateCustomItems((prev) => [
      ...prev,
      {
        ...clipboardItem,
        id: `item-${Date.now()}`,
        name: nextUniqueName(clipboardItem.name, prev),
      },
    ])
  }

  function handleRenameItem(item: CustomDesktopItem) {
    const next = window.prompt('Rename desktop item:', item.name)?.trim()
    if (!next) return
    updateCustomItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, name: next } : it)))
  }

  function handleDeleteItem(item: CustomDesktopItem) {
    updateCustomItems((prev) => prev.filter((it) => it.id !== item.id))
    if (openNoteId === item.id) setOpenNoteId(null)
  }

  function handleOpenCustomItem(item: CustomDesktopItem) {
    if (item.kind === 'folder') {
      openWindow('explorer')
    } else {
      setOpenNoteId(item.id)
    }
  }

  function triggerRefresh() {
    setRefreshing(true)
    sound('click')
    window.setTimeout(() => setRefreshing(false), 180)
  }

  useEffect(() => {
    if (power !== 'closing' && power !== 'booting') return
    const timer = window.setTimeout(
      () => setPower(power === 'closing' ? 'off' : 'ready'),
      power === 'closing' ? 650 : 1050,
    )
    return () => window.clearTimeout(timer)
  }, [power])

  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const updateHeight = () => {
      const desktop = desktopRef.current
      if (!desktop) return
      if (window.innerWidth <= 768 && viewport.height > 0) {
        desktop.style.setProperty('--visible-height', `${viewport.height}px`)
      } else {
        desktop.style.removeProperty('--visible-height')
      }
    }
    updateHeight()
    viewport.addEventListener('resize', updateHeight)
    window.addEventListener('resize', updateHeight)
    return () => {
      viewport.removeEventListener('resize', updateHeight)
      window.removeEventListener('resize', updateHeight)
    }
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.has('cmd') || window.location.pathname.replace(/\/$/, '') === '/terminal') openWindow('terminal')
  }, [openWindow])

  function toggleSound() {
    const enabled = !soundEnabled
    setSoundEnabled(enabled)
    saveSoundEnabled(enabled)
    if (enabled) void playDesktopSound('click')
  }

  function togglePet() {
    const next = !petVisible
    setPetVisible(next)
    try {
      localStorage.setItem(PET_PREF_KEY, next ? 'on' : 'off')
    } catch {
      /* ignore */
    }
  }

  function showPet() {
    setPetVisible(true)
    try {
      localStorage.setItem(PET_PREF_KEY, 'on')
    } catch {
      /* ignore */
    }
  }

  function setBackground(name: string) {
    applyBackground(name)
    setCurrentBackground(name)
  }

  function changePowerEffects(enabled: boolean) {
    setPowerEffects(enabled)
    try {
      localStorage.setItem(POWER_EFFECTS_KEY, enabled ? 'on' : 'off')
    } catch {
      /* use session state */
    }
  }

  function motionEnabled() {
    return powerEffects && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }

  function shutDown() {
    sound('shutdown')
    player.stop()
    setPower(motionEnabled() ? 'closing' : 'off')
  }

  function powerOn() {
    engineRef.current = null
    pendingCommands.current = []
    dispatch({ type: 'reset' })
    setShowingDesktop(false)
    sound('boot')
    setPower(motionEnabled() ? 'booting' : 'ready')
  }

  function cancelShutdown() {
    setPower('ready')
    requestAnimationFrame(() => desktopRef.current?.querySelector<HTMLButtonElement>('.win98-start-btn')?.focus())
  }

  function onPortfolioClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target
    if (!(target instanceof Element)) return

    const link = target.closest<HTMLAnchorElement>('a[data-terminal]')
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const command = link.dataset.terminal
    if (command) executeCommand(command)
    else openWindow('terminal')
  }

  function windowChildren(id: WindowId): ReactNode {
    const active = power === 'ready' && !showingDesktop && state.active === id && isVisible(state.windows[id])
    switch (id) {
      case 'portfolio':
        return (
          <div className="portfolio-scroll" onClick={onPortfolioClick}>
            {children}
          </div>
        )
      case 'resume':
        return <Resume pages={resumePages} />
      case 'terminal':
        return (
          <TerminalCore
            data={data}
            active={active}
            onEngineReady={handleEngineReady}
            onBackgroundChange={setCurrentBackground}
          />
        )
      case 'readme':
        return <Readme />
      case 'settings':
        return (
          <ControlPanel
            background={currentBackground}
            setBackground={setBackground}
            powerEffects={powerEffects}
            setPowerEffects={changePowerEffects}
          />
        )
      case 'player':
        return <MediaPlayer />
      case 'explorer':
        return <Explorer data={data} />
      case 'browser':
        return <Browser target={browserTarget} data={data} />
      case 'qq':
        return <QQApp />
      case 'minesweeper':
        return <Minesweeper active={active} sound={sound} />
      case 'snake':
        return <Snake active={active} sound={sound} />
      case 'tetris':
        return <Tetris active={active} sound={sound} />
    }
  }

  const context = {
    executeCommand,
    openWindow,
    focusWindow,
    minimizeWindow,
    maximizeWindow,
    closeWindow,
    selectTask,
    showingDesktop,
    toggleDesktop,
    browse: (url: string) => {
      setBrowserTarget((value) => ({ url, sequence: (value?.sequence ?? 0) + 1 }))
      openWindow('browser')
    },
    openJotion: () => {
      setBrowserTarget((value) => ({ url: JOTION_URL, sequence: (value?.sequence ?? 0) + 1 }))
      openWindow('browser')
    },
    requestShutdown: () => setPower('confirm'),
    windows: state.windows,
    activeWindow: state.active,
    soundEnabled,
    toggleSound,
    player,
    petVisible,
    togglePet,
    showPet,
  }

  return (
    <DesktopProvider value={context}>
      <div
        ref={desktopRef}
        className="win98-desktop"
        onClickCapture={(event) => {
          const target = event.target
          if (!(target instanceof Element) || target.closest('.mine-cell, [data-custom-sound]')) return
          if (target.closest('button:not(:disabled), a[href]')) sound('click')
        }}
      >
        {audioNodes}
        {power !== 'off' && power !== 'booting' && (
          <div className="desktop-session" inert={power !== 'ready'}>
            <div
              className="win98-desktop-area desktop-background"
              data-bg={currentBackground}
              style={cascadeCountStyle(cascadeCount)}
              onContextMenu={(event) => {
                if (
                  event.target instanceof Element &&
                  (event.target.closest('.desktop-window') ||
                    event.target.closest('.qqpet-anchor') ||
                    event.target.closest('.win98-context-menu'))
                ) {
                  return
                }
                event.preventDefault()
                setContextMenu({ kind: 'desktop', x: event.clientX, y: event.clientY })
              }}
            >
              <DesktopIcons
                customItems={customItems}
                sortMode={sortMode}
                refreshing={refreshing}
                onOpenCustomItem={handleOpenCustomItem}
                onContextCustomItem={(x, y, item) => setContextMenu({ kind: 'item', x, y, item })}
              />
              {currentBackground === 'matrix-bg' && <MatrixWallpaper />}
              {appIds.map((id, index) => {
                if (index >= 3 && state.windows[id] === 'closed') return null
                const { title, icon } = desktopApps[id]
                return (
                  <Window
                    key={id}
                    id={id}
                    title={title}
                    icon={icon}
                    frameless={id === 'qq'}
                    cascadeSlot={Math.max(0, state.slots.indexOf(id))}
                    cascadeCount={cascadeCount}
                    layer={3 + state.stack.indexOf(id)}
                  >
                    <Suspense
                      fallback={
                        <p className="retro-app" role="status">
                          Loading…
                        </p>
                      }
                    >
                      {windowChildren(id)}
                    </Suspense>
                  </Window>
                )
              })}

              {openNoteId &&
                (() => {
                  const note = customItems.find((item) => item.id === openNoteId)
                  if (!note) return null
                  return (
                    <div className="win98-window win98-notepad-modal" role="dialog" aria-label={note.name}>
                      <div className="win98-titlebar">
                        <span className="window-document-icon" aria-hidden="true" />
                        <span className="win98-titlebar-title">{note.name} — Notepad</span>
                        <button
                          type="button"
                          className="win98-btn win98-btn-close"
                          aria-label="Close Notepad"
                          onClick={() => setOpenNoteId(null)}
                        >
                          <span className="win98-caption-glyph" aria-hidden="true" />
                        </button>
                      </div>
                      <textarea
                        className="win98-notepad-textarea"
                        value={note.content}
                        placeholder="Type notes here (saved locally)…"
                        onChange={(event) => {
                          const val = event.target.value
                          updateCustomItems((prev) =>
                            prev.map((it) => (it.id === note.id ? { ...it, content: val } : it)),
                          )
                        }}
                      />
                    </div>
                  )
                })()}

              {contextMenu && (
                <DesktopContextMenu
                  target={contextMenu}
                  hasClipboard={Boolean(clipboardItem)}
                  autoArrange={autoArrange}
                  onClose={() => setContextMenu(null)}
                  onArrangeByName={() => setSortMode('name')}
                  onToggleAutoArrange={() => {
                    setAutoArrange((v) => !v)
                    setSortMode('default')
                  }}
                  onLineUp={triggerRefresh}
                  onRefresh={triggerRefresh}
                  onPaste={handlePasteItem}
                  onNewFolder={handleNewFolder}
                  onNewText={handleNewText}
                  onProperties={() => openWindow('settings')}
                  onOpenItem={handleOpenCustomItem}
                  onCopyItem={(item) => setClipboardItem(item)}
                  onRenameItem={handleRenameItem}
                  onDeleteItem={handleDeleteItem}
                />
              )}

              <QQPet musicPlaying={player.playing} />
            </div>
            <Taskbar />
          </div>
        )}
        {power !== 'ready' && (
          <PowerScreen power={power} cancel={cancelShutdown} shutDown={shutDown} start={powerOn} />
        )}
      </div>
    </DesktopProvider>
  )
}
