import { useEffect, useRef, useState } from 'react'
import { desktopApps } from '../lib/desktop-apps'
import { useDesktop } from '../lib/desktop-context'
import AppIcon from './AppIcon'

export default function StartMenu({ onClose }: { readonly onClose: () => void }) {
  const {
    openWindow,
    openJotion,
    executeCommand,
    soundEnabled,
    toggleSound,
    player,
    petVisible,
    togglePet,
    requestShutdown,
  } = useDesktop()
  const [programsOpen, setProgramsOpen] = useState(false)
  const [gamesOpen, setGamesOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus()
    const handlePointer = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        !ref.current?.contains(event.target) &&
        !event.target.closest('.win98-start-btn')
      ) {
        onClose()
      }
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        document.querySelector<HTMLButtonElement>('.win98-start-btn')?.focus()
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const items = Array.from(
          ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"], [role="menuitemcheckbox"]') ?? [],
        )
        if (!items.length) return
        event.preventDefault()
        const index = items.findIndex((item) => item === document.activeElement)
        const offset = event.key === 'ArrowDown' ? 1 : -1
        items[(index + offset + items.length) % items.length]?.focus()
      }
    }
    document.addEventListener('mousedown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  return (
    <div className="win98-start-menu" ref={ref} role="menu" aria-label="Start menu">
      <div className="win98-start-sidebar">
        <span className="win98-start-sidebar-text">Lewis Liu</span>
      </div>
      <div className="win98-start-items">
        <button
          className="win98-start-item"
          role="menuitem"
          onClick={() => {
            openWindow('portfolio')
            onClose()
          }}
        >
          <span className="window-folder-icon" aria-hidden="true" />
          Portfolio
        </button>
        <button
          className="win98-start-item"
          role="menuitem"
          onClick={() => {
            openWindow('resume')
            onClose()
          }}
        >
          <span className="window-document-icon" aria-hidden="true" />
          Resume
        </button>
        <button
          className="win98-start-item"
          role="menuitem"
          onClick={() => {
            openWindow('terminal')
            onClose()
          }}
        >
          <span className="win98-terminal-icon" aria-hidden="true" />
          Terminal
        </button>
        <button
          className="win98-start-item"
          role="menuitem"
          onClick={() => {
            openWindow('qq')
            onClose()
          }}
        >
          <AppIcon id="qq" iconClass={desktopApps.qq.icon} />
          QQ
        </button>
        <button
          className="win98-start-item"
          role="menuitem"
          onClick={() => {
            openJotion()
            onClose()
          }}
        >
          <span className="app-icon app-icon--jotion" aria-hidden="true">
            J
          </span>
          Jotion.exe
        </button>
        <button
          className="win98-start-item"
          role="menuitem"
          onClick={() => {
            openWindow('player')
            onClose()
          }}
        >
          <AppIcon id="player" iconClass={desktopApps.player.icon} />
          Media Player
        </button>

        <div className="win98-start-separator" role="separator" />

        {/* Cascading Programs -> Games Win98 Menu */}
        <div
          className="win98-start-submenu-anchor"
          onMouseEnter={() => {
            setProgramsOpen(true)
            setSettingsOpen(false)
          }}
          onMouseLeave={() => {
            setProgramsOpen(false)
            setGamesOpen(false)
          }}
        >
          <button
            className={`win98-start-item${programsOpen ? ' is-open' : ''}`}
            role="menuitem"
            aria-expanded={programsOpen}
            onClick={() => {
              setProgramsOpen((open) => !open)
              setSettingsOpen(false)
            }}
          >
            <span className="window-folder-icon" aria-hidden="true" />
            Programs
            <span className="win98-settings-arrow" aria-hidden="true">
              ▸
            </span>
          </button>

          {programsOpen && (
            <div className="win98-flyout win98-flyout--programs" role="group" aria-label="Programs">
              <div
                className="win98-start-submenu-anchor"
                onMouseEnter={() => setGamesOpen(true)}
                onMouseLeave={() => setGamesOpen(false)}
              >
                <button
                  className={`win98-start-item${gamesOpen ? ' is-open' : ''}`}
                  role="menuitem"
                  aria-expanded={gamesOpen}
                  onClick={() => setGamesOpen((open) => !open)}
                >
                  <span className="window-folder-icon" aria-hidden="true" />
                  Games
                  <span className="win98-settings-arrow" aria-hidden="true">
                    ▸
                  </span>
                </button>
                {gamesOpen && (
                  <div className="win98-flyout win98-flyout--games" role="group" aria-label="Games">
                    <button
                      className="win98-start-item"
                      role="menuitem"
                      onClick={() => {
                        openWindow('minesweeper')
                        onClose()
                      }}
                    >
                      <AppIcon id="minesweeper" iconClass={desktopApps.minesweeper.icon} />
                      Minesweeper
                    </button>
                    <button
                      className="win98-start-item"
                      role="menuitem"
                      onClick={() => {
                        openWindow('snake')
                        onClose()
                      }}
                    >
                      <AppIcon id="snake" iconClass={desktopApps.snake.icon} />
                      Snake
                    </button>
                    <button
                      className="win98-start-item"
                      role="menuitem"
                      onClick={() => {
                        openWindow('tetris')
                        onClose()
                      }}
                    >
                      <AppIcon id="tetris" iconClass={desktopApps.tetris.icon} />
                      Tetris
                    </button>
                  </div>
                )}
              </div>

              <button
                className="win98-start-item"
                role="menuitem"
                onClick={() => {
                  openWindow('explorer')
                  onClose()
                }}
              >
                <AppIcon id="explorer" iconClass={desktopApps.explorer.icon} />
                Windows Explorer
              </button>
              <button
                className="win98-start-item"
                role="menuitem"
                onClick={() => {
                  openWindow('browser')
                  onClose()
                }}
              >
                <AppIcon id="browser" iconClass={desktopApps.browser.icon} />
                Internet Explorer
              </button>
              <button
                className="win98-start-item"
                role="menuitem"
                onClick={() => {
                  openWindow('player')
                  onClose()
                }}
              >
                <AppIcon id="player" iconClass={desktopApps.player.icon} />
                Media Player
              </button>
              <button
                className="win98-start-item"
                role="menuitem"
                onClick={() => {
                  openWindow('readme')
                  onClose()
                }}
              >
                <span className="window-document-icon" aria-hidden="true" />
                README.TXT
              </button>
            </div>
          )}
        </div>

        {/* Cascading Settings Flyout */}
        <div
          className="win98-start-submenu-anchor"
          onMouseEnter={() => {
            setSettingsOpen(true)
            setProgramsOpen(false)
            setGamesOpen(false)
          }}
          onMouseLeave={() => setSettingsOpen(false)}
        >
          <button
            className={`win98-start-item${settingsOpen ? ' is-open' : ''}`}
            role="menuitem"
            aria-expanded={settingsOpen}
            onClick={() => {
              setSettingsOpen((open) => !open)
              setProgramsOpen(false)
            }}
          >
            <span className="win98-settings-icon" aria-hidden="true">
              ⚙
            </span>
            Settings
            <span className="win98-settings-arrow" aria-hidden="true">
              ▸
            </span>
          </button>
          {settingsOpen && (
            <div className="win98-flyout win98-flyout--settings" role="group" aria-label="Settings">
              <button
                className="win98-start-item"
                role="menuitem"
                onClick={() => {
                  openWindow('settings')
                  onClose()
                }}
              >
                <span className="app-icon app-icon--settings" aria-hidden="true" />
                Control Panel
              </button>
              <button
                className="win98-start-item"
                role="menuitem"
                onClick={() => {
                  executeCommand('theme')
                  onClose()
                }}
              >
                <span className="win98-sound-check" aria-hidden="true" />
                Terminal themes
              </button>
              <button
                className="win98-start-item"
                role="menuitem"
                onClick={() => {
                  executeCommand('background')
                  onClose()
                }}
              >
                <span className="win98-sound-check" aria-hidden="true" />
                Desktop backgrounds
              </button>
              <button
                className="win98-start-item"
                role="menuitemcheckbox"
                aria-checked={soundEnabled}
                data-custom-sound
                onClick={toggleSound}
              >
                <span className="win98-sound-check" aria-hidden="true">
                  {soundEnabled ? '✓' : ''}
                </span>
                System sound
              </button>
              <button
                className="win98-start-item"
                role="menuitemcheckbox"
                aria-checked={player.playing || player.buffering}
                data-custom-sound
                onClick={player.togglePlay}
              >
                <span className="win98-sound-check" aria-hidden="true">
                  {player.playing || player.buffering ? '✓' : ''}
                </span>
                TTPlayer Music
              </button>
              <button
                className="win98-start-item"
                role="menuitemcheckbox"
                aria-checked={petVisible}
                data-custom-sound
                onClick={togglePet}
              >
                <span className="win98-sound-check" aria-hidden="true">
                  {petVisible ? '✓' : ''}
                </span>
                Desktop Q-Pet
              </button>
            </div>
          )}
        </div>

        <div className="win98-start-separator" role="separator" />
        <button
          className="win98-start-item"
          role="menuitem"
          onClick={() => {
            onClose()
            requestShutdown()
          }}
        >
          <span className="app-icon app-icon--power" aria-hidden="true" />
          Shut Down…
        </button>
      </div>
    </div>
  )
}
