import { iconsForLevel, levelForDays } from '../../lib/qq-level'

/** Sun/moon/star level icons plus the level number, as on QQ2008 profile cards. */
export function LevelRow({ activeDays, showNumber = true }: { readonly activeDays: number; readonly showNumber?: boolean }) {
  const level = levelForDays(activeDays)
  const icons = iconsForLevel(level)
  return (
    <span className="qq-level" title={`${level} 级 · 活跃 ${activeDays} 天`}>
      {icons.map((icon, i) => (
        <img key={`${icon}-${i}`} src={`/qq/img/level/${icon}.png`} width={16} height={16} alt="" />
      ))}
      {showNumber && <em>LV{level}</em>}
    </span>
  )
}
