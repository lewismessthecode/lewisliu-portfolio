import { useCallback, useEffect, useRef, useState } from 'react'
import { desktopApps } from '../lib/desktop-apps'
import { useDesktop } from '../lib/desktop-context'
import { windows as appIds } from '../lib/window-state'
import AppIcon from './AppIcon'
import StartMenu from './StartMenu'
import SystemTray from './SystemTray'

export default function Taskbar() {
  const { windows, activeWindow, selectTask, openWindow, showingDesktop, toggleDesktop } = useDesktop()
  const [startOpen, setStartOpen] = useState(false)
  const taskList = useRef<HTMLDivElement>(null)
  const closeStart = useCallback(() => setStartOpen(false), [])

  useEffect(() => {
    const list = taskList.current
    const active = list?.querySelector('.win98-task-btn--active')
    if (!list || !active) return
    const bounds = list.getBoundingClientRect()
    const task = active.getBoundingClientRect()
    if (task.right > bounds.right) list.scrollLeft += task.right - bounds.right
    else if (task.left < bounds.left) list.scrollLeft -= bounds.left - task.left
  }, [activeWindow, showingDesktop])

  return (
    <>
      {startOpen && <StartMenu onClose={closeStart} />}
      <div className="win98-taskbar" role="toolbar" aria-label="Taskbar">
        <button
          className={`win98-start-btn${startOpen ? ' win98-start-btn--active' : ''}`}
          onClick={() => setStartOpen((open) => !open)}
          aria-expanded={startOpen}
          aria-haspopup="menu"
        >
          <span className="win98-windows-logo" aria-hidden="true">
            <span className="win98-logo-red" />
            <span className="win98-logo-green" />
            <span className="win98-logo-blue" />
            <span className="win98-logo-yellow" />
          </span>
          Start
        </button>
        <div className="quick-launch" role="group" aria-label="Quick Launch">
          <button
            className="win98-quick-launch-btn"
            type="button"
            onClick={toggleDesktop}
            aria-pressed={showingDesktop}
            aria-label="Show desktop"
            title="Show desktop"
          >
            <span className="quick-desktop-icon" aria-hidden="true" />
          </button>
          <button
            className="win98-quick-launch-btn"
            type="button"
            onClick={() => openWindow('browser')}
            aria-label="Launch Internet Explorer"
            title="Internet Explorer"
          >
            <span className={desktopApps.browser.icon} aria-hidden="true">
              e
            </span>
          </button>
          <button
            className="win98-quick-launch-btn"
            type="button"
            onClick={() => openWindow('qq')}
            aria-label="Launch QQ"
            title="QQ"
          >
            <AppIcon id="qq" iconClass={desktopApps.qq.icon} />
          </button>
        </div>
        <div className="win98-task-list" ref={taskList} aria-label="Open windows">
          {appIds.map((id) => {
            if (windows[id] === 'closed') return null
            const { icon, label } = desktopApps[id]
            const active = !showingDesktop && activeWindow === id
            return (
              <button
                key={id}
                className={`win98-task-btn${active ? ' win98-task-btn--active' : ''}`}
                onClick={() => selectTask(id)}
                aria-pressed={active}
                title={label}
              >
                <AppIcon id={id} iconClass={icon} />
                <span className="win98-task-label">{label}</span>
              </button>
            )
          })}
        </div>
        <SystemTray />
      </div>
    </>
  )
}
