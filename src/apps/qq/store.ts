import { createStore } from 'zustand/vanilla'
import {
  INITIAL_BUDDY_MEMORY,
  QQ_BUDDIES,
  QQ_INITIAL_HISTORY,
  planNudgeReply,
  planQQReply,
  type QQBuddyDialogueMemory,
  type QQBuddyId,
  type QQHistoryEntry,
  type QQMessageFontStyle,
} from '../../lib/qq-bot'

export type QQStatus = 'online' | 'qme' | 'away' | 'busy' | 'invisible' | 'offline'

export const STATUS_LABEL: Record<QQStatus, string> = {
  online: '在线',
  qme: 'Q我吧',
  away: '离开',
  busy: '忙碌',
  invisible: '隐身',
  offline: '离线',
}

export interface QQEffects {
  /** Play the "msg" / "system" sound. */
  sound(kind: 'msg' | 'system' | 'nudge'): void
  /** Open (or focus) the chat window for a buddy. */
  openChat(id: QQBuddyId): void
  /** Is the chat window for a buddy currently open and visible? */
  isChatOpen(id: QQBuddyId): boolean
  /** Shake a buddy's chat window. */
  shakeChat(id: QQBuddyId): void
}

export interface QQState {
  loggedIn: boolean
  status: QQStatus
  nick: string
  number: string
  signature: string
  threads: Record<QQBuddyId, QQHistoryEntry[]>
  memories: Record<QQBuddyId, QQBuddyDialogueMemory>
  typing: Partial<Record<QQBuddyId, boolean>>
  unreadBy: Partial<Record<QQBuddyId, number>>
  unread: number
  openUnread(): void
}

export const MY_QQ = { number: '1033574069', nick: 'Lewis', signature: '写代码，听歌，做点有意思的东西。', activeDays: 1234 }

const nowTime = () => new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

function initialThreads(): Record<QQBuddyId, QQHistoryEntry[]> {
  return Object.fromEntries(QQ_BUDDIES.map((b) => [b.id, [...QQ_INITIAL_HISTORY[b.id]]])) as Record<QQBuddyId, QQHistoryEntry[]>
}

function initialMemories(): Record<QQBuddyId, QQBuddyDialogueMemory> {
  return Object.fromEntries(QQ_BUDDIES.map((b) => [b.id, { ...INITIAL_BUDDY_MEMORY }])) as Record<QQBuddyId, QQBuddyDialogueMemory>
}

let effects: QQEffects = {
  sound: () => undefined,
  openChat: () => undefined,
  isChatOpen: () => false,
  shakeChat: () => undefined,
}
const timers: Partial<Record<QQBuddyId | '_', number[]>> = {}

// Nickname / signature survive reloads (they are "my profile").
const PROFILE_KEY = 'l98.qq.profile'
function savedProfile(): { nick: string; signature: string } {
  try {
    return { nick: MY_QQ.nick, signature: MY_QQ.signature, ...(JSON.parse(localStorage.getItem(PROFILE_KEY) ?? '{}') as object) }
  } catch {
    return { nick: MY_QQ.nick, signature: MY_QQ.signature }
  }
}
const profile = typeof localStorage === 'undefined' ? { nick: MY_QQ.nick, signature: MY_QQ.signature } : savedProfile()

export function saveProfile(patch: { nick?: string; signature?: string }): void {
  const next = { nick: qqStore.getState().nick, signature: qqStore.getState().signature, ...patch }
  qqStore.setState(next)
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
}

export const qqStore = createStore<QQState>((set, get) => ({
  loggedIn: false,
  status: 'offline',
  nick: profile.nick,
  number: MY_QQ.number,
  signature: profile.signature,
  threads: initialThreads(),
  memories: initialMemories(),
  typing: {},
  unreadBy: {},
  unread: 0,
  openUnread() {
    const first = (Object.entries(get().unreadBy) as Array<[QQBuddyId, number]>).find(([, n]) => n > 0)
    if (first) effects.openChat(first[0])
  },
}))

export function registerQQEffects(next: QQEffects): void {
  effects = next
}

function schedule(key: QQBuddyId | '_', fn: () => void, ms: number) {
  const id = window.setTimeout(fn, ms)
  ;(timers[key] ??= []).push(id)
}

function clearTimers(key: QQBuddyId | '_') {
  for (const id of timers[key] ?? []) window.clearTimeout(id)
  timers[key] = []
  qqStore.setState((s) => ({ typing: { ...s.typing, [key]: false } }))
}

function append(id: QQBuddyId, entry: QQHistoryEntry) {
  qqStore.setState((s) => ({ threads: { ...s.threads, [id]: [...s.threads[id], entry] } }))
}

function deliver(id: QQBuddyId, author: string, text: string) {
  qqStore.setState((s) => ({ typing: { ...s.typing, [id]: false } }))
  append(id, { id: `them-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, sender: 'them', author, time: nowTime(), text })
  effects.sound('msg')
  if (!effects.isChatOpen(id)) {
    qqStore.setState((s) => {
      const unreadBy = { ...s.unreadBy, [id]: (s.unreadBy[id] ?? 0) + 1 }
      return { unreadBy, unread: Object.values(unreadBy).reduce((a, b) => a + (b ?? 0), 0) }
    })
  }
}

export function markRead(id: QQBuddyId): void {
  qqStore.setState((s) => {
    if (!s.unreadBy[id]) return s
    const unreadBy = { ...s.unreadBy, [id]: 0 }
    return { unreadBy, unread: Object.values(unreadBy).reduce((a, b) => a + (b ?? 0), 0) }
  })
}

export function login(status: QQStatus = 'online'): void {
  qqStore.setState({ loggedIn: true, status })
  effects.sound('system')
  // A friend says hi shortly after you come online — the classic flashing penguin.
  schedule('_', () => {
    if (!qqStore.getState().loggedIn) return
    qqStore.setState((s) => ({ typing: { ...s.typing, xingkong: true } }))
    schedule('xingkong', () => deliver('xingkong', '星空女神', '在吗？好久不见啦 /微笑'), 2200)
  }, 9000)
}

export function logout(): void {
  for (const key of Object.keys(timers) as Array<QQBuddyId | '_'>) clearTimers(key)
  qqStore.setState({ loggedIn: false, status: 'offline', unread: 0, unreadBy: {}, typing: {} })
}

export function setStatus(status: QQStatus): void {
  if (status === 'offline') return logout()
  qqStore.setState({ status })
}

export function sendMessage(id: QQBuddyId, text: string, fontStyle: QQMessageFontStyle): void {
  const clean = text.trim()
  if (!clean) return
  append(id, { id: `me-${Date.now()}`, sender: 'me', author: qqStore.getState().nick, time: nowTime(), text: clean, fontStyle })
  clearTimers(id)
  const mem = qqStore.getState().memories[id] ?? INITIAL_BUDDY_MEMORY
  const plan = planQQReply(id, clean, mem)
  qqStore.setState((s) => ({
    memories: {
      ...s.memories,
      [id]: {
        turnCount: mem.turnCount + 1,
        greeted: mem.greeted || plan.topic === 'greeting' || plan.topic === 'greeting_repeat',
        nudgeCount: mem.nudgeCount,
        lastTopic: plan.topic,
        usedTemplateIds: plan.usedTemplateId ? [...mem.usedTemplateIds, plan.usedTemplateId] : mem.usedTemplateIds,
      },
    },
  }))
  let cursor = 0
  for (const step of plan.messages) {
    const typingAt = cursor + step.readDelayMs
    const at = typingAt + step.typingDurationMs
    cursor = at
    if (!step.isAutoReply) schedule(id, () => qqStore.setState((s) => ({ typing: { ...s.typing, [id]: true } })), typingAt)
    schedule(id, () => deliver(id, step.author, step.text), at)
  }
}

export function sendNudge(id: QQBuddyId): void {
  append(id, { id: `nudge-${Date.now()}`, sender: 'system', author: '系统', time: nowTime(), text: '您发送了一个窗口抖动。' })
  effects.sound('nudge')
  effects.shakeChat(id)
  clearTimers(id)
  const mem = qqStore.getState().memories[id] ?? INITIAL_BUDDY_MEMORY
  const plan = planNudgeReply(id, mem.nudgeCount)
  qqStore.setState((s) => ({ memories: { ...s.memories, [id]: { ...mem, nudgeCount: mem.nudgeCount + 1 } } }))
  schedule(id, () => qqStore.setState((s) => ({ typing: { ...s.typing, [id]: true } })), plan.readDelayMs)
  schedule(id, () => deliver(id, plan.author, plan.text), plan.readDelayMs + plan.typingDurationMs)
}

export function clearHistory(id: QQBuddyId): void {
  qqStore.setState((s) => ({
    threads: { ...s.threads, [id]: [{ id: `sys-${Date.now()}`, sender: 'system', author: '系统', time: nowTime(), text: '已清空当前会话记录' }] },
  }))
}
