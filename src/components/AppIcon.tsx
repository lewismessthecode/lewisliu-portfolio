import { PixelExplorerIcon, PixelMineIcon, PixelSnakeIcon, PixelTetrisIcon } from './PixelIcons'

export default function AppIcon({
  id,
  iconClass,
}: {
  readonly id: string
  readonly iconClass: string
}) {
  if (id === 'minesweeper') return <PixelMineIcon className="pixel-app-icon" />
  if (id === 'snake') return <PixelSnakeIcon className="pixel-app-icon" />
  if (id === 'tetris') return <PixelTetrisIcon className="pixel-app-icon" />
  if (id === 'explorer') return <PixelExplorerIcon className="pixel-app-icon" />
  if (id === 'qq') return <img src="/qq/img/qq-classic.png" alt="" className="pixel-app-icon qq-classic-icon" draggable={false} />
  if (id === 'browser') {
    return (
      <span className={iconClass} aria-hidden="true">
        e
      </span>
    )
  }
  return <span className={iconClass} aria-hidden="true" />
}
