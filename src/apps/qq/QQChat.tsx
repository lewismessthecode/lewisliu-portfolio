import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { QQ_BUDDIES, type QQBuddyId, type QQMessageFontStyle } from '../../lib/qq-bot'
import { useOs, type AppProps } from '../../os/kernel'
import { emoticonSrc, EMOTICONS, renderMessage } from './emoticons'
import { clearHistory, markRead, qqStore, sendMessage, sendNudge } from './store'
import './qq.css'

const BIG_TOOLS = ['Video', 'MutiAudio', 'SendFile', 'Share', 'QQSQQ', '3DShow', 'Game', 'Music', 'Pet', 'Invite', 'BlackList'] as const
const BIG_LABEL: Record<(typeof BIG_TOOLS)[number], string> = {
  Video: '视频聊天', MutiAudio: '语音聊天', SendFile: '传送文件', Share: '共享', QQSQQ: '远程协助', '3DShow': 'QQ秀', Game: '游戏', Music: '音乐', Pet: 'QQ宠物', Invite: '邀请好友', BlackList: '加入黑名单',
}
const COLORS = ['#000000', '#ff0000', '#0000ff', '#008000', '#800080', '#ff8000', '#008080', '#808080']

export default function QQChat({ win, active }: AppProps) {
  const os = useOs()
  const id = win.props.buddy as QQBuddyId
  const buddy = QQ_BUDDIES.find((b) => b.id === id) ?? QQ_BUDDIES[0]
  const messages = useStore(qqStore, (s) => s.threads[id])
  const typing = useStore(qqStore, (s) => Boolean(s.typing[id]))
  const loggedIn = useStore(qqStore, (s) => s.loggedIn)
  const nick = useStore(qqStore, (s) => s.nick)
  const [draft, setDraft] = useState('')
  const [font, setFont] = useState<QQMessageFontStyle>({ fontSize: 12, bold: false, color: '#000000' })
  const [panel, setPanel] = useState<'none' | 'emo' | 'font'>('none')
  const [history, setHistory] = useState(false)
  const logRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    os.wm.setTitle(win.id, `与 ${buddy.name} 交谈中`)
  }, [buddy.name, os, win.id])

  useEffect(() => {
    if (active || win.state !== 'minimized') markRead(id)
  }, [active, win.state, id, messages.length])

  useLayoutEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [messages.length, typing])

  useEffect(() => {
    if (active) inputRef.current?.focus({ preventScroll: true })
  }, [active])

  const send = () => {
    if (!draft.trim()) return
    if (!loggedIn) {
      void os.msgBox({ title: 'QQ2008', icon: 'warning', text: '您当前处于离线状态，无法发送消息。请先登录 QQ。' })
      return
    }
    sendMessage(id, draft, font)
    setDraft('')
    setPanel('none')
  }

  const insertEmo = (code: string) => {
    const el = inputRef.current
    const at = el?.selectionStart ?? draft.length
    setDraft(draft.slice(0, at) + code + draft.slice(at))
    setPanel('none')
    requestAnimationFrame(() => el?.focus())
  }

  const show = (path: string, label: string) => <img className="qq-show-img" src={path} alt={label} draggable={false} />
  const shown = history ? messages : messages.slice(-60)

  return (
    <div className="qq-im">
      <div className="qq-im-title" data-drag>
        <img src={buddy.avatar} width={16} height={16} alt="" />
        <span data-drag>与 {buddy.name} 交谈中</span>
        <button type="button" className="qq-cap qq-im-min" aria-label="最小化" onClick={() => os.wm.minimize(win.id)} />
        <button type="button" className="qq-cap qq-im-max" aria-label="最大化" onClick={() => os.wm.toggleMaximize(win.id)} />
        <button type="button" className="qq-cap qq-im-close" aria-label="关闭" onClick={() => os.wm.close(win.id)} />
      </div>
      <div className="qq-im-info" data-drag>
        <b>{buddy.name}</b>
        <span className="qq-im-sig">{typing ? <em>对方正在输入…</em> : renderMessage(buddy.signature)}</span>
      </div>
      <div className="qq-im-tabs" role="tablist" aria-label="聊天窗口">
        {['聊天', '娱乐', '应用', '工具'].map((t, i) => (
          <span key={t} role="tab" aria-selected={i === 0} className={i === 0 ? 'is-on' : undefined}>
            {t}
          </span>
        ))}
      </div>
      <div className="qq-im-bigbar">
        {BIG_TOOLS.map((t) => (
          <button
            key={t}
            type="button"
            title={BIG_LABEL[t]}
            onClick={() => (t === 'Music' ? os.launch('ttplayer') : t === 'Game' ? os.launch('solitaire') : void os.msgBox({ title: BIG_LABEL[t], icon: 'info', text: `${buddy.name} 当前无法接受${BIG_LABEL[t]}请求。` }))}
          >
            <img src={`/qq/img/im/${t === 'BlackList' ? 'IMBigToolBarBlackList' : `IMBigToolbar${t}`}.png`} width={24} height={24} alt={BIG_LABEL[t]} />
          </button>
        ))}
      </div>
      <div className="qq-im-main">
        <div className="qq-im-left">
          <div className="qq-im-log" ref={logRef} aria-live="polite">
            {!history && messages.length > 60 && (
              <button type="button" className="qq-link qq-more" onClick={() => setHistory(true)}>
                查看更多消息
              </button>
            )}
            {shown.map((m) =>
              m.sender === 'system' ? (
                <p key={m.id} className="qq-msg-sys">
                  {m.text}
                </p>
              ) : (
                <div key={m.id} className={`qq-msg ${m.sender === 'me' ? 'is-me' : 'is-them'}`}>
                  <div className="qq-msg-head">
                    {m.sender === 'me' ? nick : m.author} {m.time}
                  </div>
                  <div
                    className="qq-msg-body"
                    style={m.fontStyle ? { fontSize: m.fontStyle.fontSize, fontWeight: m.fontStyle.bold ? 700 : 400, color: m.fontStyle.color } : undefined}
                  >
                    {renderMessage(m.text)}
                  </div>
                </div>
              ),
            )}
          </div>
          {panel === 'font' && (
            <div className="qq-fontbar">
              <select value={font.fontSize} onChange={(e) => setFont({ ...font, fontSize: Number(e.target.value) as 12 | 14 | 16 })} aria-label="字号">
                {[12, 14, 16].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button type="button" className={`qq-tool${font.bold ? ' is-on' : ''}`} onClick={() => setFont({ ...font, bold: !font.bold })}>
                <b>B</b>
              </button>
              {COLORS.map((c) => (
                <button key={c} type="button" className={`qq-color${font.color === c ? ' is-on' : ''}`} style={{ background: c }} aria-label={c} onClick={() => setFont({ ...font, color: c })} />
              ))}
            </div>
          )}
          <div className="qq-im-smallbar">
            <button type="button" className={`qq-tool${panel === 'font' ? ' is-on' : ''}`} title="设置字体颜色和格式" onClick={() => setPanel(panel === 'font' ? 'none' : 'font')}>
              <img src="/qq/img/im/IMSmallToolbarFont.png" width={16} height={16} alt="字体" />
            </button>
            <button type="button" className={`qq-tool${panel === 'emo' ? ' is-on' : ''}`} title="选择表情" onClick={() => setPanel(panel === 'emo' ? 'none' : 'emo')}>
              <img src="/qq/img/im/IMSmallToolbarFace.png" width={16} height={16} alt="表情" />
            </button>
            <button type="button" className="qq-tool" title="发送窗口抖动" onClick={() => (loggedIn ? sendNudge(id) : os.wm.shake(win.id))}>
              <img src="/qq/img/im/IMSmallToolbarAction.png" width={16} height={16} alt="窗口抖动" />
            </button>
            <button type="button" className="qq-tool" title="发送图片" disabled>
              <img src="/qq/img/im/IMSmallToolbarPicture.png" width={16} height={16} alt="图片" />
            </button>
            <button type="button" className="qq-tool" title="捕捉屏幕" disabled>
              <img src="/qq/img/im/IMSmallToolbarCatch.png" width={16} height={16} alt="截图" />
            </button>
            <button type="button" className="qq-tool" title="QQ炫铃" disabled>
              <img src="/qq/img/im/IMSmallToolbarQRing.png" width={16} height={16} alt="炫铃" />
            </button>
            <span className="qq-flex" />
            <button type="button" className="qq-tool qq-history" title="消息记录" onClick={() => setHistory(!history)}>
              <img src="/qq/img/MsgManagerButton.png" width={16} height={16} alt="" /> 消息记录
            </button>
          </div>
          {panel === 'emo' && (
            <div className="qq-emo-grid" role="listbox" aria-label="表情">
              {EMOTICONS.map((code) => (
                <button key={code} type="button" title={code} aria-label={code} onClick={() => insertEmo(`/${code}`)}>
                  <img src={emoticonSrc(code)} width={24} height={24} alt={code} />
                </button>
              ))}
            </div>
          )}
          <textarea
            ref={inputRef}
            className="qq-im-input"
            value={draft}
            aria-label="输入消息"
            style={{ fontSize: font.fontSize, fontWeight: font.bold ? 700 : 400, color: font.color }}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.keyCode === 229) return
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
                e.preventDefault()
                send()
              } else if (e.altKey && e.key.toLowerCase() === 's') {
                e.preventDefault()
                send()
              } else if (e.altKey && e.key.toLowerCase() === 'c') {
                e.preventDefault()
                os.wm.close(win.id)
              }
            }}
          />
          <div className="qq-im-actions">
            <button type="button" className="qq-btn" onClick={() => clearHistory(id)}>
              清屏
            </button>
            <span className="qq-flex" />
            <button type="button" className="qq-btn" onClick={() => os.wm.close(win.id)}>
              关闭(<u>C</u>)
            </button>
            <button type="button" className="qq-btn qq-btn-primary" onClick={send}>
              发送(<u>S</u>)
            </button>
          </div>
        </div>
        <div className="qq-im-show">
          <div className="qq-show-box">{show(buddy.showGif, `${buddy.name} 的QQ秀`)}</div>
          <div className="qq-show-box">{show(buddy.showGif === '/qq/img/im/show1.gif' ? '/qq/img/im/show3.gif' : '/qq/img/im/show1.gif', '我的QQ秀')}</div>
        </div>
      </div>
    </div>
  )
}
