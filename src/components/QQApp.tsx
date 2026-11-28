import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useDesktop } from '../lib/desktop-context'
import {
  INITIAL_BUDDY_MEMORY,
  QQ_BUDDIES,
  QQ_EMOTICONS,
  QQ_INITIAL_HISTORY,
  planNudgeReply,
  planQQReply,
  type QQBuddyDialogueMemory,
  type QQBuddyId,
  type QQHistoryEntry,
  type QQMessageFontStyle,
} from '../lib/qq-bot'
import type { QQLevelIcon } from '../lib/qq-bot'

function nowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function renderWithEmoticons(text: string): string {
  let out = text
  for (const emo of QQ_EMOTICONS) {
    out = out.split(emo.code).join(emo.glyph)
  }
  return out
}

function QQLevelIcons({ levels }: { readonly levels: readonly QQLevelIcon[] }) {
  return (
    <span className="qq-level-row" aria-hidden="true">
      {levels.map((lvl, idx) => (
        <img key={`${lvl}-${idx}`} src={`/qq/img/level/${lvl}.png`} alt="" className="qq-level-img" />
      ))}
    </span>
  )
}

const MY_QQ_NUMBER = '1033574069'
const PRESET_ACCOUNTS = [MY_QQ_NUMBER, '826410912', '901283746'] as const
const FONT_COLORS = ['#000000', '#1d3c8e', '#7c2d7a', '#0f5c36'] as const
const STATUS_OPTIONS = ['在线', 'Q我吧', '离开', '忙碌'] as const

export default function QQApp() {
  const { openWindow, closeWindow, minimizeWindow, soundEnabled, showPet } = useDesktop()
  const [view, setView] = useState<'login' | 'workspace'>('login')
  const [chatOpen, setChatOpen] = useState(true)
  const [activeBuddy, setActiveBuddy] = useState<QQBuddyId>('xingkong')
  const [myStatus, setMyStatus] = useState<(typeof STATUS_OPTIONS)[number]>('在线')
  const [statusMenuOpen, setStatusMenuOpen] = useState(false)
  const [mainMenuOpen, setMainMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [threads, setThreads] = useState<Record<QQBuddyId, QQHistoryEntry[]>>(() => {
    const copy: Partial<Record<QQBuddyId, QQHistoryEntry[]>> = {}
    for (const buddy of QQ_BUDDIES) {
      copy[buddy.id] = [...QQ_INITIAL_HISTORY[buddy.id]]
    }
    return copy as Record<QQBuddyId, QQHistoryEntry[]>
  })
  const [buddyMemories, setBuddyMemories] = useState<Record<QQBuddyId, QQBuddyDialogueMemory>>(() => {
    const copy: Partial<Record<QQBuddyId, QQBuddyDialogueMemory>> = {}
    for (const buddy of QQ_BUDDIES) {
      copy[buddy.id] = { ...INITIAL_BUDDY_MEMORY }
    }
    return copy as Record<QQBuddyId, QQBuddyDialogueMemory>
  })
  const [typingBuddies, setTypingBuddies] = useState<Partial<Record<QQBuddyId, boolean>>>({})
  const [draft, setDraft] = useState('')
  const [showEmoticons, setShowEmoticons] = useState(false)
  const [showFontBar, setShowFontBar] = useState(false)
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false)
  const [fontStyle, setFontStyle] = useState<QQMessageFontStyle>({ fontSize: 12, bold: false, color: '#000000' })
  const [nudging, setNudging] = useState(false)
  const [friendsOpen, setFriendsOpen] = useState(true)
  const [groupsOpen, setGroupsOpen] = useState(true)
  const [activePanelTab, setActivePanelTab] = useState<'friends' | 'address' | 'groups' | 'recent'>('friends')
  const [activeChatTab, setActiveChatTab] = useState<'chat' | 'fun' | 'app' | 'tools'>('chat')
  const [activeSideBar, setActiveSideBar] = useState<'friends' | 'zone' | 'music' | 'games'>('friends')
  const [showTheirLook, setShowTheirLook] = useState(true)
  const [showMyLook, setShowMyLook] = useState(true)

  // Login dialog state
  const [loginAccount, setLoginAccount] = useState(MY_QQ_NUMBER)
  const [loginPassword, setLoginPassword] = useState('••••••••')
  const [autoLogin, setAutoLogin] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [softKeyboardOpen, setSoftKeyboardOpen] = useState(false)
  const [settingsNoteOpen, setSettingsNoteOpen] = useState(false)
  const [shieldRepaired, setShieldRepaired] = useState(false)
  const [loginTip, setLoginTip] = useState('')

  const logRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const pendingTimersRef = useRef<Record<string, number[]>>({})
  const memoryRef = useRef(buddyMemories)
  memoryRef.current = buddyMemories

  const buddy = QQ_BUDDIES.find((b) => b.id === activeBuddy) ?? QQ_BUDDIES[0]
  const messages = threads[activeBuddy]
  const isBuddyTyping = Boolean(typingBuddies[activeBuddy])

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }, [messages, activeBuddy, view, chatOpen, isBuddyTyping])

  useEffect(() => {
    const timersMap = pendingTimersRef.current
    return () => {
      for (const ids of Object.values(timersMap)) {
        for (const id of ids) window.clearTimeout(id)
      }
    }
  }, [])

  useEffect(() => {
    if (!statusMenuOpen && !mainMenuOpen) return
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (!target.closest('#qq-real-status-btn, .qq-popup-menu')) {
        setStatusMenuOpen(false)
      }
      if (!target.closest('#qq-real-menu, .qq-popup-menu')) {
        setMainMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [statusMenuOpen, mainMenuOpen])

  function clearBuddyTimers(buddyId: QQBuddyId) {
    const timers = pendingTimersRef.current[buddyId]
    if (timers?.length) {
      for (const id of timers) window.clearTimeout(id)
    }
    pendingTimersRef.current[buddyId] = []
    setTypingBuddies((prev) => (prev[buddyId] ? { ...prev, [buddyId]: false } : prev))
  }

  function scheduleBuddyTimer(buddyId: QQBuddyId, fn: () => void, delayMs: number) {
    const id = window.setTimeout(fn, delayMs)
    const list = pendingTimersRef.current[buddyId] ?? []
    pendingTimersRef.current[buddyId] = [...list, id]
  }

  function playMsgSound() {
    if (!soundEnabled) return
    try {
      const audio = new Audio('/qq/sound/msg.mp3')
      audio.volume = 0.35
      void audio.play()
    } catch {
      // ignore
    }
  }

  function openBuddyChat(buddyId: QQBuddyId) {
    setActiveBuddy(buddyId)
    setChatOpen(true)
    setShowHistoryDrawer(false)
    setShowEmoticons(false)
  }

  function sendMessage(text: string) {
    const clean = text.trim()
    if (!clean) return
    const targetId = activeBuddy
    const userMsg: QQHistoryEntry = {
      id: `me-${Date.now()}`,
      sender: 'me',
      author: 'Lewis',
      time: nowTime(),
      text: clean,
      fontStyle: { ...fontStyle },
    }

    setThreads((prev) => ({
      ...prev,
      [targetId]: [...prev[targetId], userMsg],
    }))
    setDraft('')
    setShowEmoticons(false)

    // Debounce rapid bursts per buddy so consecutive user lines yield one cohesive response
    clearBuddyTimers(targetId)

    const mem = memoryRef.current[targetId] ?? INITIAL_BUDDY_MEMORY
    const plan = planQQReply(targetId, clean, mem)
    const nextMemory: QQBuddyDialogueMemory = {
      turnCount: mem.turnCount + 1,
      greeted: mem.greeted || plan.topic === 'greeting' || plan.topic === 'greeting_repeat',
      nudgeCount: mem.nudgeCount,
      lastTopic: plan.topic,
      usedTemplateIds: plan.usedTemplateId ? [...mem.usedTemplateIds, plan.usedTemplateId] : mem.usedTemplateIds,
    }
    setBuddyMemories((prev) => ({ ...prev, [targetId]: nextMemory }))

    let cursorMs = 0
    plan.messages.forEach((step) => {
      const startTypingAt = cursorMs + step.readDelayMs
      const deliverAt = startTypingAt + step.typingDurationMs
      cursorMs = deliverAt

      if (!step.isAutoReply) {
        scheduleBuddyTimer(
          targetId,
          () => setTypingBuddies((prev) => ({ ...prev, [targetId]: true })),
          startTypingAt,
        )
      }

      scheduleBuddyTimer(
        targetId,
        () => {
          setTypingBuddies((prev) => ({ ...prev, [targetId]: false }))
          playMsgSound()
          setThreads((prev) => ({
            ...prev,
            [targetId]: [
              ...prev[targetId],
              {
                id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                sender: 'them',
                author: step.author,
                time: nowTime(),
                text: step.text,
              },
            ],
          }))
        },
        deliverAt,
      )
    })
  }

  function triggerNudge() {
    const targetId = activeBuddy
    setNudging(true)
    playMsgSound()
    window.setTimeout(() => setNudging(false), 520)

    const nudgeMsg: QQHistoryEntry = {
      id: `nudge-${Date.now()}`,
      sender: 'system',
      author: '系统',
      time: nowTime(),
      text: '⚡ 您发送了一个窗口抖动！',
    }
    setThreads((prev) => ({
      ...prev,
      [targetId]: [...prev[targetId], nudgeMsg],
    }))

    clearBuddyTimers(targetId)
    const mem = memoryRef.current[targetId] ?? INITIAL_BUDDY_MEMORY
    const plan = planNudgeReply(targetId, mem.nudgeCount)
    setBuddyMemories((prev) => ({
      ...prev,
      [targetId]: { ...mem, nudgeCount: mem.nudgeCount + 1 },
    }))

    scheduleBuddyTimer(
      targetId,
      () => setTypingBuddies((prev) => ({ ...prev, [targetId]: true })),
      plan.readDelayMs,
    )
    scheduleBuddyTimer(
      targetId,
      () => {
        setTypingBuddies((prev) => ({ ...prev, [targetId]: false }))
        playMsgSound()
        setThreads((prev) => ({
          ...prev,
          [targetId]: [
            ...prev[targetId],
            {
              id: `nudge-res-${Date.now()}`,
              sender: 'them',
              author: plan.author,
              time: nowTime(),
              text: plan.text,
            },
          ],
        }))
      },
      plan.readDelayMs + plan.typingDurationMs,
    )
  }

  function clearCurrentHistory() {
    setThreads((prev) => ({
      ...prev,
      [activeBuddy]: [
        {
          id: `sys-${Date.now()}`,
          sender: 'system',
          author: '系统',
          time: nowTime(),
          text: '已清空当前会话记录',
        },
      ],
    }))
  }

  function restoreInitialHistory() {
    setThreads((prev) => ({
      ...prev,
      [activeBuddy]: [...QQ_INITIAL_HISTORY[activeBuddy]],
    }))
  }

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredFriends = QQ_BUDDIES.filter(
    (b) =>
      b.group === 'friends' &&
      (!normalizedQuery ||
        b.name.toLowerCase().includes(normalizedQuery) ||
        b.signature.toLowerCase().includes(normalizedQuery) ||
        b.qqNumber.includes(normalizedQuery)),
  )
  const filteredGroups = QQ_BUDDIES.filter(
    (b) =>
      b.group === 'groups' &&
      (!normalizedQuery ||
        b.name.toLowerCase().includes(normalizedQuery) ||
        b.signature.toLowerCase().includes(normalizedQuery)),
  )

  const signedInAccount = loginAccount.trim() || MY_QQ_NUMBER

  /* ─── 1:1 Authentic QQ用户登录 Dialog ─── */
  if (view === 'login') {
    return (
      <div className="qq2008-login-shell" role="dialog" aria-label="QQ用户登录">
        <div className="qq2008-login-titlebar" data-window-drag>
          <img src="/qq/img/qq-classic.png" alt="" className="qq2008-login-titleicon" />
          <span className="qq2008-login-titletext">QQ用户登录</span>
          <div className="qq2008-login-winctrls">
            <button type="button" aria-label="最小化 QQ 登录框" onClick={() => minimizeWindow('qq')}>
              _
            </button>
            <button type="button" aria-label="最大化禁用" disabled>
              □
            </button>
            <button type="button" className="is-close" aria-label="关闭 QQ 登录框" onClick={() => closeWindow('qq')}>
              ×
            </button>
          </div>
        </div>

        <div className="qq2008-login-banner">
          <img src="/qq/img/login_banner.png" alt="QQ" />
        </div>

        <form
          className="qq2008-login-body"
          onSubmit={(event) => {
            event.preventDefault()
            setAccountMenuOpen(false)
            setView('workspace')
            setChatOpen(true)
          }}
        >
          <div className="qq2008-login-card">
            <div className="qq2008-login-row">
              <button
                type="button"
                className="qq2008-label-btn"
                onClick={() => setAccountMenuOpen((v) => !v)}
              >
                QQ帐号 ▾
              </button>
              <span className="qq2008-arrow-badge" aria-hidden="true">
                ➔
              </span>
              <div className="qq2008-acc-box">
                <input
                  id="qq-real-acc"
                  type="text"
                  value={loginAccount}
                  placeholder="<请在这儿输入QQ帐号>"
                  onChange={(event) => setLoginAccount(event.target.value)}
                />
                <button
                  type="button"
                  className="qq2008-dropdown-btn"
                  aria-label="选择历史 QQ 帐号"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                />
                {accountMenuOpen && (
                  <div className="qq2008-acc-menu" role="menu">
                    {PRESET_ACCOUNTS.map((acc) => (
                      <button
                        key={acc}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setLoginAccount(acc)
                          setAccountMenuOpen(false)
                        }}
                      >
                        {acc}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                className="qq2008-blue-link"
                onClick={() => setLoginTip(`预设演示号：${MY_QQ_NUMBER}（也可直接输入其他 QQ 号）`)}
              >
                申请帐号
              </button>
            </div>

            <div className="qq2008-login-row">
              <label htmlFor="qq-real-pwd" className="qq2008-label">
                QQ密码
              </label>
              <button
                type="button"
                className="qq2008-kbd-btn"
                title="软键盘输入"
                aria-label="打开软键盘"
                onClick={() => setSoftKeyboardOpen((v) => !v)}
              >
                ⌨
              </button>
              <div className="qq2008-pwd-box">
                <input
                  id="qq-real-pwd"
                  type="password"
                  value={loginPassword}
                  onChange={(event) => setLoginPassword(event.target.value)}
                />
                <span className="qq2008-lock-glyph" title="加密保护" aria-hidden="true">
                  🔒
                </span>
              </div>
              <button
                type="button"
                className="qq2008-blue-link"
                onClick={() => {
                  setLoginPassword('••••••••')
                  setLoginTip('本地离线体验版无需真实密码，直接点“登录”即可')
                }}
              >
                忘了密码?
              </button>
            </div>

            {softKeyboardOpen && (
              <div className="qq2008-softkbd" role="group" aria-label="QQ 软键盘">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Q', '清空'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setLoginPassword((prev) => (k === '清空' ? '' : `${prev}${k}`))}
                  >
                    {k}
                  </button>
                ))}
              </div>
            )}

            <div className="qq2008-status-row">
              <span className="qq2008-status-lbl">状态：</span>
              <span className={`qq2008-dot is-${myStatus === '在线' || myStatus === 'Q我吧' ? 'online' : 'away'}`} />
              <select
                value={myStatus}
                aria-label="在线状态"
                onChange={(e) => setMyStatus(e.target.value as (typeof STATUS_OPTIONS)[number])}
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              <label className="qq2008-autologin">
                <input
                  type="checkbox"
                  checked={autoLogin}
                  onChange={(e) => setAutoLogin(e.target.checked)}
                />
                自动登录
              </label>
            </div>
          </div>

          <div className="qq2008-login-actions">
            <button type="button" className="qq2008-gloss-btn is-disabled" disabled>
              <img src="/qq/img/security_normal.png" alt="" />
              查杀木马
            </button>
            <button
              type="button"
              className="qq2008-gloss-btn"
              onClick={() => setSettingsNoteOpen((v) => !v)}
            >
              设置 ↓
            </button>
            <span style={{ flex: 1 }} />
            <button type="submit" className="qq2008-gloss-btn is-primary">
              登 录
            </button>
          </div>

          {(settingsNoteOpen || loginTip) && (
            <div className="qq2008-settings-strip">
              {loginTip || '网络类型：TCP 直连 · 登录服务器：sz.tencent.com:443'}
            </div>
          )}

          <div className="qq2008-security-card">
            <span className={`qq2008-shield${shieldRepaired ? ' is-fixed' : ''}`} aria-hidden="true">
              {shieldRepaired ? '✓' : '✕'}
            </span>
            <p>
              {shieldRepaired ? (
                <>安全防护组件已恢复正常，可以安心输入 QQ 密码登录啦！</>
              ) : (
                <>
                  查杀木马功能已失效，可能被木马屏蔽，建议您使用软键盘输入密码。
                  <button type="button" onClick={() => setShieldRepaired(true)}>
                    点这里立即修复
                  </button>
                </>
              )}
            </p>
          </div>
        </form>
      </div>
    )
  }

  const inputPreviewStyle: CSSProperties = {
    fontSize: `${fontStyle.fontSize}px`,
    fontWeight: fontStyle.bold ? 700 : 400,
    color: fontStyle.color,
  }

  /* ─── Dual Independent QQ2008 Workspace (Left Main Panel + Independent IM Window) ─── */
  return (
    <div className={`qq-real-workspace${nudging ? ' qq-shell--nudge' : ''}`}>
      {/* Left Independent Narrow QQ Main Panel */}
      <aside className="qq-real-panel" aria-label="QQ 主面板">
        <div className="qq-real-skin">
          <div className="qq-real-titlebar" data-window-drag>
            <div className="qq-real-title-l" />
            <div className="qq-real-title-c">
              <img src="/qq/img/qq-classic.png" alt="" className="qq-panel-titleicon" />
              <span className="qq-panel-titleword">QQ2008</span>
            </div>
            <div className="qq-real-title-r" />
            <div className="qq-real-title-btns">
              <button type="button" className="qq-sys-min" title="最小化" onClick={() => minimizeWindow('qq')} />
              <button type="button" className="qq-sys-color" title="皮肤主题" aria-disabled="true" />
              <button type="button" className="qq-sys-close" title="关闭 QQ" onClick={() => closeWindow('qq')} />
            </div>
          </div>

          <div className="qq-real-head">
            <div className="qq-real-head-l" />
            <div className="qq-real-head-c" />
            <div className="qq-real-head-r" />
            <div
              id="qq-real-avatar"
              role="img"
              aria-label={`Lewis (${signedInAccount})`}
              title={`QQ: ${signedInAccount}`}
            />
            <button
              type="button"
              id="qq-real-status-btn"
              title="更改在线状态"
              aria-label="更改在线状态"
              aria-expanded={statusMenuOpen}
              onClick={() => setStatusMenuOpen((v) => !v)}
            />
            {statusMenuOpen && (
              <div className="qq-popup-menu qq-status-popup" role="menu" aria-label="选择在线状态">
                {STATUS_OPTIONS.map((status) => (
                  <button
                    key={status}
                    type="button"
                    role="menuitemradio"
                    aria-checked={myStatus === status}
                    className={myStatus === status ? 'is-active' : ''}
                    onClick={() => {
                      setMyStatus(status)
                      setStatusMenuOpen(false)
                    }}
                  >
                    <span
                      className={`qq2008-dot is-${status === '在线' || status === 'Q我吧' ? 'online' : 'away'}`}
                      aria-hidden="true"
                    />
                    {status}
                  </button>
                ))}
              </div>
            )}
            <div id="qq-real-nick" title={`QQ: ${signedInAccount}`}>
              Lewis <span>[{myStatus}]</span>
            </div>
            <div className="qq-real-head-badges">
              <QQLevelIcons levels={['sun', 'sun', 'moon', 'star']} />
              <span className="qq-mail-count" title={`QQ ${signedInAccount} · 5 封未读邮件`}>
                <img src="/qq/img/MailButton.png" alt="" />
                <span>5</span>
              </span>
            </div>
          </div>

          <div className="qq-real-searchbar">
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="搜索我的好友…"
              aria-label="搜索好友"
            />
            {searchQuery && (
              <button
                type="button"
                className="qq-search-clear"
                aria-label="清空搜索"
                onClick={() => {
                  setSearchQuery('')
                  searchInputRef.current?.focus()
                }}
              >
                ×
              </button>
            )}
          </div>

          <div className="qq-real-body">
            <div className="qq-real-body-l" />
            <div className="qq-real-body-c" />
            <div className="qq-real-body-r" />

            <div className="qq-real-panelbar">
              <button
                type="button"
                className={activeSideBar === 'friends' ? 'active' : ''}
                title="QQ 好友"
                onClick={() => {
                  setActiveSideBar('friends')
                  setActivePanelTab('friends')
                }}
              >
                <img src="/qq/img/panel-bar/FriendButton.png" alt="好友" />
              </button>
              <button
                type="button"
                title="拍拍网"
                aria-disabled="true"
              >
                <img src="/qq/img/panel-bar/IntegratePanel.png" alt="应用" />
              </button>
              <button
                type="button"
                className={activeSideBar === 'music' ? 'active' : ''}
                title="千千静听"
                onClick={() => {
                  setActiveSideBar('music')
                  openWindow('player')
                }}
              >
                <img src="/qq/img/QQMusicButton.png" alt="音乐" />
              </button>
              <button
                type="button"
                className={activeSideBar === 'games' ? 'active' : ''}
                title="QQ 小游戏（俄罗斯方块）"
                onClick={() => {
                  setActiveSideBar('games')
                  openWindow('tetris')
                }}
              >
                <img src="/qq/img/GameButton.png" alt="游戏" />
              </button>
              <button
                type="button"
                title="唤醒桌面 Q 宠"
                onClick={showPet}
              >
                <img src="/qq/img/OpenPet.png" alt="宠物" />
              </button>
              <button type="button" title="网络硬盘（资源管理器）" onClick={() => openWindow('explorer')}>
                <img src="/qq/img/panel-bar/NetDiskButton.png" alt="硬盘" />
              </button>
            </div>

            <div className="qq-real-friendbox">
              <button
                type="button"
                className={`qq-real-boxbtn${activePanelTab === 'friends' ? ' is-cur' : ''}`}
                onClick={() => setActivePanelTab('friends')}
              >
                QQ好友
              </button>
              <div className="qq-real-friendlist">
                <button
                  type="button"
                  className={`qq-real-group${friendsOpen ? ' on' : ''}`}
                  onClick={() => setFriendsOpen((v) => !v)}
                >
                  我的好友 ({filteredFriends.length}/{QQ_BUDDIES.filter((b) => b.group === 'friends').length})
                </button>
                {friendsOpen &&
                  filteredFriends.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`qq-real-friend${activeBuddy === item.id ? ' is-selected' : ''}`}
                      onClick={() => openBuddyChat(item.id)}
                      onDoubleClick={() => openBuddyChat(item.id)}
                    >
                      <img src={item.avatar} alt="" className="qq-real-favatar" />
                      <div className="qq-real-finfo">
                        <div className="qq-real-fname">
                          <span>{item.name}</span>
                          {item.status !== '在线' && <em className="qq-fstatus">[{item.status}]</em>}
                          <img src={`/qq/img/level/${item.levels[0]}.png`} alt="" className="qq-level-img" />
                        </div>
                        <div className="qq-real-fmotto">{item.signature}</div>
                      </div>
                    </button>
                  ))}

                <button
                  type="button"
                  className={`qq-real-group${groupsOpen ? ' on' : ''}`}
                  onClick={() => setGroupsOpen((v) => !v)}
                >
                  QQ群/校友录 ({filteredGroups.length}/{QQ_BUDDIES.filter((b) => b.group === 'groups').length})
                </button>
                {groupsOpen &&
                  filteredGroups.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`qq-real-friend${activeBuddy === item.id ? ' is-selected' : ''}`}
                      onClick={() => openBuddyChat(item.id)}
                      onDoubleClick={() => openBuddyChat(item.id)}
                    >
                      <img src={item.avatar} alt="" className="qq-real-favatar" />
                      <div className="qq-real-finfo">
                        <div className="qq-real-fname">{item.name}</div>
                        <div className="qq-real-fmotto">{item.statusLabel}</div>
                      </div>
                    </button>
                  ))}
              </div>
              <button
                type="button"
                className={`qq-real-boxbtn${activePanelTab === 'address' ? ' is-cur' : ''}`}
                onClick={() => {
                  setActivePanelTab('address')
                  setFriendsOpen(true)
                }}
              >
                通讯录
              </button>
              <button
                type="button"
                className={`qq-real-boxbtn${activePanelTab === 'groups' ? ' is-cur' : ''}`}
                onClick={() => {
                  setActivePanelTab('groups')
                  setGroupsOpen(true)
                }}
              >
                QQ群/社区
              </button>
              <button
                type="button"
                className={`qq-real-boxbtn${activePanelTab === 'recent' ? ' is-cur' : ''}`}
                onClick={() => setActivePanelTab('recent')}
              >
                最近联系人
              </button>
            </div>
          </div>

          <div className="qq-real-toolbar">
            <div className="qq-real-tb-l" />
            <div className="qq-real-tb-c" />
            <div className="qq-real-tb-r" />
            <div className="qq-real-tb-row1">
              <button type="button" title="唤醒桌面 Q 宠" onClick={showPet}>
                <img src="/qq/img/OpenPet.png" alt="Q宠" />
              </button>
              <button type="button" title="千千静听" onClick={() => openWindow('player')}>
                <img src="/qq/img/QQMusicButton.png" alt="音乐" />
              </button>
              <button type="button" title="QQ 游戏（贪吃蛇）" onClick={() => openWindow('snake')}>
                <img src="/qq/img/GameButton.png" alt="游戏" />
              </button>
              <button type="button" title="90后回忆杀群" onClick={() => openBuddyChat('classgroup')}>
                <img src="/qq/img/ChatRoomButton.png" alt="聊天室" />
              </button>
              <button
                type="button"
                title="消息记录"
                onClick={() => {
                  setChatOpen(true)
                  setShowHistoryDrawer((v) => !v)
                }}
              >
                <img src="/qq/img/MsgManagerButton.png" alt="信息" />
              </button>
              <button type="button" title="IE / 怀旧浏览器" onClick={() => openWindow('browser')}>
                <img src="/qq/img/TTButton.png" alt="浏览器" />
              </button>
            </div>
            <button
              type="button"
              id="qq-real-menu"
              title="QQ 主菜单"
              aria-label="打开 QQ 主菜单"
              aria-expanded={mainMenuOpen}
              onClick={() => setMainMenuOpen((v) => !v)}
            />
            {mainMenuOpen && (
              <div className="qq-popup-menu qq-main-popup" role="menu" aria-label="QQ 主菜单">
                <div className="qq-popup-head">
                  {signedInAccount} · {myStatus}
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    openWindow('player')
                    setMainMenuOpen(false)
                  }}
                >
                  打开千千静听
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    showPet()
                    setMainMenuOpen(false)
                  }}
                >
                  唤醒桌面 Q 宠
                </button>
                <div className="qq-popup-sep" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMainMenuOpen(false)
                    setView('login')
                  }}
                >
                  切换帐号 (重新登录)
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMainMenuOpen(false)
                    closeWindow('qq')
                  }}
                >
                  退出 QQ
                </button>
              </div>
            )}
            <button
              type="button"
              id="qq-real-search"
              onClick={() => searchInputRef.current?.focus()}
            >
              查找
            </button>
          </div>
        </div>
      </aside>

      {/* Right Independent QQ2008 Chat Window (Closing keeps Main Panel open!) */}
      {chatOpen && (
        <section className="qq-real-im" aria-label={`与 ${buddy.name} 聊天中`}>
          <div className="qq-real-im-title" data-window-drag>
            <img src="/qq/img/im/icon.png" alt="" className="qq-real-im-icon" />
            <span>
              与 <strong>{buddy.name}</strong> 聊天中
              {isBuddyTyping && <em className="qq-typing-badge"> （对方正在输入…）</em>}
            </span>
            <QQLevelIcons levels={buddy.levels} />
            <div className="qq-real-im-winctrls">
              <button
                type="button"
                className="qq-im-min"
                title="收起聊天框"
                onClick={() => setChatOpen(false)}
              />
              <button type="button" className="qq-im-max" title="还原" aria-disabled="true" />
              <button
                type="button"
                className="qq-im-close"
                title="关闭聊天框"
                onClick={() => setChatOpen(false)}
              />
            </div>
          </div>

          <div className="qq-real-im-tabs" role="tablist" aria-label="聊天窗口功能标签">
            {(
              [
                { id: 'chat', label: '聊天' },
                { id: 'fun', label: '娱乐' },
                { id: 'app', label: '应用' },
                { id: 'tools', label: '工具' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeChatTab === tab.id}
                className={activeChatTab === tab.id ? 'is-active' : ''}
                onClick={() => setActiveChatTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="qq-real-bigbar">
            <button
              type="button"
              style={{ backgroundImage: "url('/qq/img/im/IMBigToolbarQQSQQ.png')" }}
              aria-disabled="true"
              title="语音通话（演示模式暂不可用）"
            >
              语音
            </button>
            <button
              type="button"
              style={{ backgroundImage: "url('/qq/img/im/IMBigToolbarSendFile.png')" }}
              aria-disabled="true"
              title="传送文件（演示模式暂不可用）"
            >
              传文件
            </button>
            <button
              type="button"
              className="qq-bigbar-sms"
              style={{ backgroundImage: "url('/qq/img/MobileMsgButton.png')" }}
              aria-disabled="true"
              title="手机短信（演示模式暂不可用）"
            >
              短信
            </button>
            <button
              type="button"
              style={{ backgroundImage: "url('/qq/img/im/IMBigToolbarVideo.png')" }}
              aria-disabled="true"
              title="视频通话（演示模式暂不可用）"
            >
              视频
            </button>
            <button
              type="button"
              style={{ backgroundImage: "url('/qq/img/im/IMBigToolbar3DShow.png')" }}
              aria-pressed={showTheirLook || showMyLook}
              onClick={() => {
                const next = !(showTheirLook || showMyLook)
                setShowTheirLook(next)
                setShowMyLook(next)
              }}
            >
              3D秀
            </button>
            <button
              type="button"
              style={{ backgroundImage: "url('/qq/img/im/IMBigToolbarInvite.png')" }}
              aria-disabled="true"
              title="邀请好友（演示模式暂不可用）"
            >
              邀请
            </button>
          </div>

          <div className="qq-real-im-body">
            <div className="qq-real-im-main">
              <div className="qq-real-im-chatbox">
                <div className="qq-real-friend-bar">
                  <img src={buddy.avatar} alt="" />
                  <span>
                    {buddy.name}({buddy.qqNumber}) [{buddy.statusLabel}]：{buddy.signature}
                  </span>
                </div>

                <div className="qq-real-msglist" ref={logRef} role="log" aria-live="polite">
                  {messages.map((msg) => {
                    const bodyStyle: CSSProperties | undefined =
                      msg.sender === 'me' && msg.fontStyle
                        ? {
                            fontSize: `${msg.fontStyle.fontSize}px`,
                            fontWeight: msg.fontStyle.bold ? 700 : 400,
                            color: msg.fontStyle.color,
                          }
                        : undefined
                    return (
                      <div key={msg.id} className={`qq-real-msg qq-real-msg--${msg.sender}`}>
                        {msg.sender !== 'system' && (
                          <p className="qq-real-msg-head">
                            {msg.author}
                            <span>{msg.time}</span>
                          </p>
                        )}
                        <p className="qq-real-msg-body" style={bodyStyle}>
                          {renderWithEmoticons(msg.text)}
                        </p>
                      </div>
                    )
                  })}
                  {isBuddyTyping && (
                    <div className="qq-real-msg qq-real-msg--typing">
                      <span>{buddy.name} 正在输入…</span>
                    </div>
                  )}
                </div>

                {showHistoryDrawer && (
                  <div className="qq-history-drawer" role="region" aria-label="消息记录">
                    <div className="qq-history-head">
                      <span>消息记录 · {buddy.name}（共 {messages.length} 条）</span>
                      <div className="qq-history-actions">
                        <button type="button" onClick={restoreInitialHistory}>
                          恢复初始对话
                        </button>
                        <button type="button" onClick={clearCurrentHistory}>
                          清屏
                        </button>
                        <button type="button" onClick={() => setShowHistoryDrawer(false)} aria-label="关闭消息记录">
                          ×
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {showFontBar && (
                  <div className="qq-font-bar" role="group" aria-label="字体样式">
                    <span>字号</span>
                    {([12, 14, 16] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        className={fontStyle.fontSize === sz ? 'is-active' : ''}
                        onClick={() => setFontStyle((f) => ({ ...f, fontSize: sz }))}
                      >
                        {sz}
                      </button>
                    ))}
                    <button
                      type="button"
                      className={fontStyle.bold ? 'is-active' : ''}
                      onClick={() => setFontStyle((f) => ({ ...f, bold: !f.bold }))}
                    >
                      <b>B</b>
                    </button>
                    <span className="qq-font-sep" />
                    {FONT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`qq-color-swatch${fontStyle.color === c ? ' is-active' : ''}`}
                        style={{ backgroundColor: c }}
                        aria-label={`字体颜色 ${c}`}
                        onClick={() => setFontStyle((f) => ({ ...f, color: c }))}
                      />
                    ))}
                  </div>
                )}

                <div className="qq-real-smallbar">
                  <button
                    type="button"
                    style={{ backgroundImage: "url('/qq/img/im/IMSmallToolbarFont.png')" }}
                    title="字体格式"
                    aria-pressed={showFontBar}
                    onClick={() => setShowFontBar((v) => !v)}
                  />
                  <button
                    type="button"
                    style={{ backgroundImage: "url('/qq/img/im/IMSmallToolbarFace.png')" }}
                    title="选择表情"
                    aria-pressed={showEmoticons}
                    onClick={() => setShowEmoticons((v) => !v)}
                  />
                  <button
                    type="button"
                    style={{ backgroundImage: "url('/qq/img/im/IMSmallToolbarOtherContent.png')" }}
                    title="发送窗口抖动"
                    onClick={triggerNudge}
                  />
                  <span className="qq-smallbar-sep" />
                  <button
                    type="button"
                    style={{ backgroundImage: "url('/qq/img/im/IMSmallToolbarPicture.png')" }}
                    aria-disabled="true"
                    title="发送图片（演示模式暂不可用）"
                  />
                  <button
                    type="button"
                    style={{ backgroundImage: "url('/qq/img/im/IMSmallToolbarCatch.png')" }}
                    aria-disabled="true"
                    title="屏幕截图（演示模式暂不可用）"
                  />
                  <button
                    type="button"
                    style={{ backgroundImage: "url('/qq/img/im/IMSmallToolbarScene.png')" }}
                    aria-disabled="true"
                    title="聊天场景（演示模式暂不可用）"
                  />
                  <button
                    type="button"
                    style={{ backgroundImage: "url('/qq/img/im/IMSmallToolbarSuperbag.png')" }}
                    aria-disabled="true"
                    title="魔法表情（演示模式暂不可用）"
                  />
                  <button
                    type="button"
                    style={{ backgroundImage: "url('/qq/img/im/IMSmallToolbarPtt.png')" }}
                    aria-disabled="true"
                    title="语音消息（演示模式暂不可用）"
                  />
                  <span className="qq-smallbar-spacer" />
                  <button
                    type="button"
                    className={`qq-smallbar-history${showHistoryDrawer ? ' is-active' : ''}`}
                    aria-pressed={showHistoryDrawer}
                    onClick={() => setShowHistoryDrawer((v) => !v)}
                    title="显示 / 隐藏消息记录操作栏"
                  >
                    聊天记录
                  </button>
                </div>

                {showEmoticons && (
                  <div className="qq-emoticon-box" role="group" aria-label="QQ 表情">
                    {QQ_EMOTICONS.map((emo) => (
                      <button
                        key={emo.code}
                        type="button"
                        title={emo.code}
                        onClick={() => {
                          setDraft((prev) => `${prev}${emo.code}`)
                          setShowEmoticons(false)
                        }}
                      >
                        {emo.glyph}
                      </button>
                    ))}
                  </div>
                )}

                <textarea
                  className="qq-real-input"
                  style={inputPreviewStyle}
                  value={draft}
                  placeholder={`给 ${buddy.name} 发消息…`}
                  aria-label="输入 QQ 消息"
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && (event.ctrlKey || !event.shiftKey)) {
                      event.preventDefault()
                      sendMessage(draft)
                    }
                  }}
                />
              </div>

              <div className="qq-real-im-btns">
                <span className="qq-real-send-hint">按 Enter / Ctrl+Enter 键发送消息</span>
                <span style={{ flex: 1 }} />
                <button type="button" className="qq-btn" onClick={() => setChatOpen(false)}>
                  关闭(C)
                </button>
                <button type="button" className="qq-btn qq-btn--bold" onClick={() => sendMessage(draft)}>
                  发送(S)
                </button>
              </div>
            </div>

            {(showTheirLook || showMyLook) && (
              <aside className="qq-real-im-side" aria-label="QQ秀">
                <div className="qq-real-side-block qq-real-side-show">
                  <button
                    type="button"
                    className="qq-real-side-btn"
                    aria-expanded={showTheirLook}
                    onClick={() => setShowTheirLook((v) => !v)}
                  >
                    <span className="qq-side-label">
                      <i className="qq-side-star" aria-hidden="true">
                        ✸
                      </i>
                      对方形象
                    </span>
                    <span className="qq-side-chevron" aria-hidden="true">
                      {showTheirLook ? '▼' : '▲'}
                    </span>
                  </button>
                  {showTheirLook && (
                    <div
                      className="qq-real-showimg"
                      style={{ backgroundImage: `url('${buddy.showGif}')` }}
                      role="img"
                      aria-label={`${buddy.name} 的 QQ 秀`}
                    />
                  )}
                </div>

                <div className="qq-real-side-block qq-real-side-show">
                  <button
                    type="button"
                    className="qq-real-side-btn"
                    aria-expanded={showMyLook}
                    onClick={() => setShowMyLook((v) => !v)}
                  >
                    <span className="qq-side-label">
                      <i className="qq-side-star" aria-hidden="true">
                        ✸
                      </i>
                      我的形象
                    </span>
                    <span className="qq-side-chevron" aria-hidden="true">
                      {showMyLook ? '▼' : '▲'}
                    </span>
                  </button>
                  {showMyLook && (
                    <div
                      className="qq-real-showimg"
                      style={{ backgroundImage: "url('/qq/img/im/show3.gif')" }}
                      role="img"
                      aria-label="我的 QQ 秀"
                    />
                  )}
                </div>
              </aside>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
