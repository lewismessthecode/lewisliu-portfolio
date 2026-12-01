import { QQ_BUDDIES, type QQBuddyId } from '../../lib/qq-bot'
import { daysToNextLevel, levelForDays } from '../../lib/qq-level'
import { useOs } from '../../os/kernel'
import { renderMessage } from './emoticons'
import { LevelRow } from './LevelRow'
import { MY_QQ, qqStore, saveProfile } from './store'

/** The floating 资料卡 shown when hovering an avatar (QQ2008 style). */
export default function ProfileCard({
  id,
  x,
  y,
  onEnter,
  onLeave,
  onOpenChat,
}: {
  readonly id: string
  readonly x: number
  readonly y: number
  readonly onEnter: () => void
  readonly onLeave: () => void
  readonly onOpenChat: (id: QQBuddyId) => void
}) {
  const os = useOs()
  const me = id === 'me'
  const buddy = me ? undefined : QQ_BUDDIES.find((b) => b.id === id)
  const qq = qqStore.getState()
  const name = me ? qq.nick : buddy?.name
  const number = me ? qq.number : buddy?.qqNumber
  const signature = me ? qq.signature : buddy?.signature
  const activeDays = me ? MY_QQ.activeDays : buddy?.activeDays ?? 0
  const location = me ? '深圳' : buddy?.location ?? '深圳'
  const show = me ? '/qq/img/im/show1.gif' : buddy?.showGif ?? '/qq/img/im/show1.gif'
  if (!name) return null

  return (
    <div
      className="qq-card"
      style={{ left: Math.max(4, x), top: Math.max(4, Math.min(y, window.innerHeight - 300)) }}
      role="dialog"
      aria-label={`${name} 的资料`}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
    >
      <div className="qq-card-title">
        {name} 的资料
        <button type="button" aria-label="关闭资料卡" onClick={onLeave}>×</button>
      </div>
      <div className="qq-card-body">
        <img className="qq-card-show" src={show} alt={`${name} 的QQ秀`} />
        <div className="qq-card-info">
          <p className="qq-card-name">
            <b>{name}</b> <span>({number})</span>
          </p>
          <p className="qq-card-sig">{renderMessage(signature ?? '')}</p>
          <p className="qq-card-level">
            <LevelRow activeDays={activeDays} />
            <span className="qq-card-days">
              {activeDays}天 · {daysToNextLevel(activeDays)}天后升级到 LV{levelForDays(activeDays) + 1}
            </span>
          </p>
          <p className="qq-card-loc">深圳 {location === '深圳' ? '' : location}</p>
        </div>
      </div>
      <div className="qq-card-actions">
        <button type="button" onClick={() => onOpenChat((me ? QQ_BUDDIES[0].id : buddy!.id) as QQBuddyId)}>发消息</button>
        <button type="button" onClick={() => os.launch('qzone')}>QQ空间</button>
        {me && (
          <button
            type="button"
            onClick={() => {
              const next = window.prompt('修改昵称', qq.nick)?.trim()
              if (next) saveProfile({ nick: next })
            }}
          >
            改昵称
          </button>
        )}
      </div>
    </div>
  )
}
