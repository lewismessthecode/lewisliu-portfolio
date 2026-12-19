import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from 'zustand'
import { QQ_BUDDIES, type QQBuddy } from '../../lib/qq-bot'
import { useOs, type AppProps } from '../../os/kernel'
import { Menu, type MenuEntry } from '../../os/ui/Menu'
import { renderMessage } from './emoticons'
import { LevelRow } from './LevelRow'
import ProfileCard from './ProfileCard'
import { logout, qqStore, saveProfile, setStatus, STATUS_LABEL, type QQStatus, MY_QQ } from './store'
import './qq.css'

const STATUS_OF: Record<QQBuddy['status'], 'online' | 'away' | 'busy' | 'qme'> = { 在线: 'online', Q我吧: 'qme', 离开: 'away', 忙碌: 'busy', 群聊: 'online' }

const TABS = [
  { id: 'friends', icon: 'FriendButton', label: 'QQ好友' },
  { id: 'groups', icon: 'IntegratePanel', label: 'QQ群' },
  { id: 'recent', icon: 'ContentsButton', label: '最近联系人' },
  { id: 'mobile', icon: 'MobileButton', label: '通讯录' },
  { id: 'netdisk', icon: 'NetDiskButton', label: '网络硬盘' },
] as const

const APP_BUTTONS: Array<{ img: string; label: string; app?: string }> = [
  { img: 'MobileMsgButton', label: '移动QQ' },
  { img: 'GameButton', label: 'QQ游戏', app: 'solitaire' },
  { img: 'QQMusicButton', label: 'QQ音乐', app: 'ttplayer' },
  { img: 'TTButton', label: 'TT浏览器', app: 'iexplore' },
  { img: 'ChatRoomButton', label: '聊天室' },
  { img: 'QQTVButton', label: 'QQLive' },
  { img: 'OpenPet', label: 'QQ宠物' },
  { img: 'MsgManagerButton', label: '消息管理器' },
]

export default function QQPanel({ win }: AppProps) {
  const os = useOs()
  const qq = useStore(qqStore)
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('friends')
  const [open, setOpen] = useState<Record<string, boolean>>({ friends: true, strangers: false, blacklist: false, groups: true })
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuEntry[] } | null>(null)
  const [editingSig, setEditingSig] = useState(false)
  const [sigDraft, setSigDraft] = useState('')
  const [card, setCard] = useState<{ id: string; x: number; y: number } | null>(null)
  const hoverTimer = useRef(0)
  const search = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => () => window.clearTimeout(hoverTimer.current), [])
  const nearMenu = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return { x: r.left, y:r.bottom } }

  const openCard = (id: string, el: HTMLElement) => {
    window.clearTimeout(hoverTimer.current)
    hoverTimer.current = window.setTimeout(() => {
      // The card is portalled out of the panel (its drop-shadow filter would
      // otherwise become the containing block for position: fixed).
      const r = el.getBoundingClientRect()
      const panel = el.closest('.qq-panel')?.getBoundingClientRect() ?? r
      const x = panel.left - 252 >= 4 ? panel.left - 252 : Math.min(panel.right + 4, window.innerWidth - 250)
      setCard({ id, x, y: r.top })
    }, 300)
  }
  const closeCard = () => {
    window.clearTimeout(hoverTimer.current)
    hoverTimer.current = window.setTimeout(() => setCard(null), 220)
  }

  const chat = (id: QQBuddy['id']) => os.launch('qqchat', { key: id, props: { buddy: id } })
  const needle = query.trim().toLowerCase()
  const match = (b: QQBuddy) => !needle || b.name.toLowerCase().includes(needle) || b.qqNumber.includes(needle)
  const friends = QQ_BUDDIES.filter((b) => b.group === 'friends' && match(b))
  const groups = QQ_BUDDIES.filter((b) => b.group === 'groups' && match(b))
  const recent = QQ_BUDDIES.filter((b) => qq.threads[b.id].some((m) => m.sender === 'me') || (qq.unreadBy[b.id] ?? 0) > 0)
  const results = needle ? QQ_BUDDIES.filter(match) : []

  const statusMenu = (x: number, y: number) =>
    setMenu({
      x,
      y,
      items: [
        ...(['online', 'qme', 'away', 'busy', 'invisible', 'offline'] as QQStatus[]).map((s) => ({ label: STATUS_LABEL[s], radio: true, checked: qq.status === s, onSelect: () => (s === 'offline' ? quit() : setStatus(s)) })),
      ],
    })

  const quit = () => {
    logout()
    os.wm.closeApp('qqchat')
    os.wm.close(win.id)
  }

  const mainMenu = (x: number, y: number) =>
    setMenu({
      x,
      y,
      items: [
        { label: '我的QQ空间', onSelect: () => os.launch('qzone') },
        { label: 'QQ农场', onSelect: () => os.launch('farm') },
        { label: '抢车位', onSelect: () => os.launch('parking') },
        { label: '我的资料', onSelect: () => void os.msgBox({ title: '我的资料', icon: 'info', text: `昵称：${qq.nick}\nQQ号码：${qq.number}\n个性签名：${qq.signature}` }) },
        'sep',
        { label: '系统设置', onSelect: () => os.launch('display') },
        { label: '消息管理器', disabled: true },
        'sep',
        { label: '切换用户', onSelect: () => { quit(); os.launch('qq') } },
        { label: '退出', onSelect: quit },
      ],
    })

  const buddyRow = (b: QQBuddy) => {
    const st = STATUS_OF[b.status]
    const unread = qq.unreadBy[b.id] ?? 0
    return (
      <li
        key={b.id}
        className={`qq-buddy${selected === b.id ? ' is-selected' : ''}${unread ? ' is-unread' : ''}`}
        onContextMenu={(e) => {
          e.preventDefault()
          setSelected(b.id)
          setMenu({ x: e.clientX, y: e.clientY, items: [{ label: '发送即时消息', bold: true, onSelect: () => chat(b.id) }, { label: '查看资料', onSelect: () => void os.msgBox({ title: `${b.name} 的资料`, icon: 'info', text: `昵称：${b.name}\nQQ号码：${b.qqNumber}\n状态：${b.statusLabel}\n签名：${b.signature}` }) }, 'sep', { label: '移动联系人至黑名单', disabled: true }] })
        }}
      >
        <button type="button" className="qq-buddy-hit" title={`${b.name} · ${b.qqNumber} · 双击聊天`}
          onClick={(e) => { setSelected(b.id); if (e.detail === 0 || !matchMedia('(hover: hover) and (pointer: fine)').matches) chat(b.id) }}
          onDoubleClick={() => chat(b.id)}
          aria-label={`${b.name}，${b.statusLabel}${unread ? `，${unread} 条未读` : ''}，打开聊天`}>
        <span
          className={`qq-avatar st-${st}`}
          onPointerEnter={(e) => openCard(b.id, e.currentTarget)}
          onPointerLeave={closeCard}
        >
          <img src={b.avatar} width={40} height={40} alt="" />
        </span>
        <span className="qq-buddy-text">
          <span className="qq-buddy-name">
            {b.name}
            {st === 'away' && <em> [离开]</em>}
            {st === 'busy' && <em> [忙碌]</em>}
            {st === 'qme' && <em> [Q我吧]</em>}
          </span>
          <span className="qq-buddy-sig">{renderMessage(b.signature)}</span>
        </span>
        {!!unread && <span className="qq-unread-count" aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
        </button>
      </li>
    )
  }

  const group = (id: string, label: string, list: QQBuddy[], total = list.length) => (
    <div key={id} className="qq-group">
      <button type="button" className="qq-group-head" aria-expanded={Boolean(open[id])} onClick={() => setOpen((o) => ({ ...o, [id]: !o[id] }))}>
        <img src={`/qq/img/${open[id] ? 'group_open' : 'group_close'}.png`} width={16} height={16} alt="" />
        {label} [{list.length}/{total}]
      </button>
      {open[id] && <ul>{list.map(buddyRow)}</ul>}
    </div>
  )

  return (
    <div className="qq-frame qq-panel">
      <div className="qq-title" data-drag>
        <span className="qq-title-text" data-drag>
          QQ2008
        </span>
        <button type="button" className="qq-cap qq-cap-min" aria-label="最小化" onClick={() => os.wm.minimize(win.id)} />
        <button type="button" className="qq-cap qq-cap-close" aria-label="关闭" onClick={() => os.wm.minimize(win.id)} />
      </div>
      <div className="qq-header" data-drag>
        <span
          className={`qq-me-avatar st-${qq.status}`}
          onPointerEnter={(e) => openCard('me', e.currentTarget)}
          onPointerLeave={closeCard}
        >
          <img src="/qq/img/avatar/50.png" width={34} height={34} alt="" />
        </span>
        <div className="qq-me" data-drag>
          <button type="button" className="qq-me-name" onClick={(e) => { const { x,y } = nearMenu(e.currentTarget); statusMenu(x,y) }} data-menu-anchor>
            <b>{qq.nick}</b>
            <span className={`qq-dot st-${qq.status}`} />
            <span className="qq-me-status">({STATUS_LABEL[qq.status]})</span> ▾
          </button>
          <span className="qq-me-level">
            <LevelRow activeDays={MY_QQ.activeDays} showNumber={false} />
          </span>
          {editingSig ? (
            <input
              className="qq-me-sig-input"
              autoFocus
              value={sigDraft}
              maxLength={40}
              aria-label="个性签名"
              onChange={(e) => setSigDraft(e.target.value)}
              onBlur={(e) => {
                if (e.currentTarget.dataset.cancel !== 'true') saveProfile({ signature: sigDraft.trim() || MY_QQ.signature })
                setEditingSig(false)
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return
                if (e.key === 'Enter') e.currentTarget.blur()
                if (e.key === 'Escape') { e.currentTarget.dataset.cancel = 'true'; e.currentTarget.blur() }
              }}
              onPointerDown={(e) => e.stopPropagation()}
            />
          ) : (
            <button type="button"
              className="qq-me-sig"
              title="点击修改个性签名"
              onClick={() => {
                setSigDraft(qq.signature)
                setEditingSig(true)
              }}
            >
              {renderMessage(qq.signature)}
            </button>
          )}
          <span className="qq-me-tools">
            <img src="/qq/img/QQHome.png" width={16} height={16} alt="QQ空间" title="QQ空间" onClick={() => os.launch('qzone')} />
            <img src="/qq/img/MailButton.png" width={16} height={16} alt="邮箱" title="QQ邮箱" onClick={() => window.open('mailto:lewis.o.liu@gmail.com')} />
            <img src="/qq/img/ColorButton_Normal.png" width={16} height={16} alt="换肤" title="更改外观" onClick={() => os.launch('display')} />
          </span>
        </div>
      </div>
      <div className="qq-body">
        <div className="qq-search">
          <input ref={search} type="search" placeholder="搜索联系人或 QQ 号" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="搜索联系人"
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return
              if (e.key === 'Escape' && query) { e.stopPropagation(); setQuery('') }
              if (e.key === 'ArrowDown') { e.preventDefault(); list.current?.querySelector<HTMLButtonElement>('.qq-buddy-hit')?.focus() }
              if (e.key === 'Enter' && results.length === 1) chat(results[0].id)
            }} />
          {query ? <button type="button" className="qq-search-clear" aria-label="清空搜索" onClick={() => {setQuery(''); search.current?.focus()}}>×</button> : <img src="/qq/img/SearchButton.png" width={16} height={16} alt="" />}
        </div>
        <div className="qq-main">
          <div className="qq-rail" role="tablist">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} title={t.label} className={`qq-rail-tab${tab === t.id ? ' is-on' : ''}`} onClick={() => {setTab(t.id); setQuery('')}}>
                <img src={`/qq/img/panel-bar/${t.icon}.png`} width={24} height={24} alt={t.label} />
              </button>
            ))}
          </div>
          <div className="qq-list" ref={list}>
            {needle ? <>
              <p className="qq-search-summary" role="status">{results.length ? `找到 ${results.length} 位联系人` : '没有匹配的联系人'}</p>
              {results.length > 0 && <ul>{results.map(buddyRow)}</ul>}
            </> : <>
            {tab === 'friends' && (
              <>
                {group('friends', '我的好友', friends, QQ_BUDDIES.filter((b) => b.group === 'friends').length)}
                {group('strangers', '陌生人', [])}
                {group('blacklist', '黑名单', [])}
              </>
            )}
            {tab === 'groups' && group('groups', '我的QQ群', groups)}
            {tab === 'recent' && (recent.length ? <ul>{recent.map(buddyRow)}</ul> : <p className="qq-empty">暂无最近联系人</p>)}
            {(tab === 'mobile' || tab === 'netdisk') && <p className="qq-empty">此功能未在复刻版中提供。</p>}
            </>}
          </div>
        </div>
      </div>
      <div className="qq-bottom">
        <div className="qq-apps">
          {APP_BUTTONS.map((b) => (
            <button key={b.img} type="button" title={b.label} onClick={() => (b.app ? os.launch(b.app) : void os.msgBox({ title: b.label, icon: 'info', text: `${b.label} 服务暂时无法连接，请稍后再试。` }))}>
              <img src={`/qq/img/${b.img}.png`} width={16} height={16} alt={b.label} />
            </button>
          ))}
        </div>
        <div className="qq-bottom-row">
          <button type="button" className="qq-menu-btn" aria-label="菜单" data-menu-anchor onClick={(e) => mainMenu(e.clientX, e.clientY - 180)} />
          <button type="button" className="qq-btn qq-small" onClick={() => {setTab('friends'); search.current?.focus()}}>
            查找
          </button>
          <button type="button" className="qq-btn qq-small" onClick={() => (qq.unread ? qqStore.getState().openUnread() : void os.msgBox({ title: '消息管理器', icon: 'info', text: '没有新消息。' }))}>
            消息{qq.unread ? `(${qq.unread})` : ''}
          </button>
          <button type="button" className="qq-btn qq-small" title="QQ空间 / 农场 / 抢车位" onClick={() => os.launch('qzone')}>
            空间
          </button>
          <button type="button" className="qq-btn qq-small" onClick={() => os.launch('farm')}>
            农场
          </button>
        </div>
      </div>
      {card &&
        createPortal(
          <div className="l98-qq-portal">
            <ProfileCard id={card.id} x={card.x} y={card.y} onEnter={() => window.clearTimeout(hoverTimer.current)} onLeave={closeCard} onOpenChat={(id) => { setCard(null); chat(id) }} />
          </div>,
          document.querySelector('.desk') ?? document.body,
        )}
      {menu && <Menu items={menu.items} x={menu.x} y={menu.y} onClose={() => setMenu(null)} />}
    </div>
  )
}
