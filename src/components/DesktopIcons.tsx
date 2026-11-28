import { desktopApps } from '../lib/desktop-apps'
import { useDesktop } from '../lib/desktop-context'
import AppIcon from './AppIcon'
import type { CustomDesktopItem } from './DesktopContextMenu'

const baseShortcuts = [
  { id: 'browser', icon: desktopApps.browser.icon, label: desktopApps.browser.label },
  { id: 'explorer', icon: desktopApps.explorer.icon, label: desktopApps.explorer.label },
  { id: 'portfolio', icon: 'desktop-folder', label: desktopApps.portfolio.label },
  { id: 'resume', icon: 'desktop-document', label: desktopApps.resume.label },
  { id: 'terminal', icon: 'desktop-prompt', label: desktopApps.terminal.label },
  { id: 'readme', icon: 'desktop-document', label: desktopApps.readme.label },
  { id: 'jotion', icon: 'app-icon app-icon--jotion', label: 'Jotion.exe' },
  { id: 'qq', icon: desktopApps.qq.icon, label: desktopApps.qq.label },
  { id: 'player', icon: desktopApps.player.icon, label: desktopApps.player.label },
] as const

export default function DesktopIcons({
  customItems,
  sortMode,
  refreshing,
  onOpenCustomItem,
  onContextCustomItem,
}: {
  readonly customItems: readonly CustomDesktopItem[]
  readonly sortMode: 'default' | 'name'
  readonly refreshing: boolean
  readonly onOpenCustomItem: (item: CustomDesktopItem) => void
  readonly onContextCustomItem: (x: number, y: number, item: CustomDesktopItem) => void
}) {
  const { openWindow, openJotion } = useDesktop()

  const shortcuts =
    sortMode === 'name'
      ? [...baseShortcuts].sort((a, b) => a.label.localeCompare(b.label))
      : baseShortcuts

  const sortedCustom =
    sortMode === 'name'
      ? [...customItems].sort((a, b) => a.name.localeCompare(b.name))
      : customItems

  return (
    <div className={`win98-icons${refreshing ? ' is-refreshing' : ''}`} aria-label="Desktop shortcuts">
      {shortcuts.map(({ id, icon, label }) =>
        id === 'jotion' ? (
          <button key={id} className="win98-icon" type="button" onClick={openJotion}>
            <span className={icon} aria-hidden="true">
              J
            </span>
            <span className="win98-icon-label">{label}</span>
          </button>
        ) : (
          <button key={id} className="win98-icon" type="button" onClick={() => openWindow(id)}>
            {id === 'terminal' ? (
              <span className={icon} aria-hidden="true">
                &gt;_
              </span>
            ) : id === 'portfolio' || id === 'resume' || id === 'readme' ? (
              <span className={icon} aria-hidden="true" />
            ) : (
              <AppIcon id={id} iconClass={icon} />
            )}
            <span className="win98-icon-label">{label}</span>
          </button>
        ),
      )}

      {sortedCustom.map((item) => (
        <button
          key={item.id}
          className="win98-icon win98-icon--custom"
          type="button"
          onClick={() => onOpenCustomItem(item)}
          onContextMenu={(event) => {
            event.preventDefault()
            event.stopPropagation()
            onContextCustomItem(event.clientX, event.clientY, item)
          }}
        >
          <span className={item.kind === 'folder' ? 'desktop-folder' : 'desktop-document'} aria-hidden="true" />
          <span className="win98-icon-label">{item.name}</span>
        </button>
      ))}
    </div>
  )
}
