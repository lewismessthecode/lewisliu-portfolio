import { useEffect, useState } from 'react'
import { useOs, type AppProps } from '../../os/kernel'
import { login, MY_QQ, qqStore, STATUS_LABEL, type QQStatus } from './store'
import './qq.css'

const ACCOUNTS = [MY_QQ.number, '826410912', '901283746']

/** QQ2008 login dialog. */
export default function QQLogin({ win }: AppProps) {
  const os = useOs()
  const [account, setAccount] = useState(MY_QQ.number)
  const [password, setPassword] = useState('lewis1998')
  const [remember, setRemember] = useState(true)
  const [auto, setAuto] = useState(false)
  const [status, setStatus] = useState<QQStatus>('online')
  const [stage, setStage] = useState<'form' | 'connecting'>('form')
  const [progress, setProgress] = useState(0)

  // Already logged in → this shortcut just brings up the buddy panel.
  useEffect(() => {
    if (qqStore.getState().loggedIn) {
      os.wm.close(win.id)
      os.launch('qqpanel')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (stage !== 'connecting') return
    const id = window.setInterval(() => setProgress((p) => p + 1), 260)
    return () => window.clearInterval(id)
  }, [stage])

  useEffect(() => {
    if (progress < 6) return
    login(status)
    os.wm.close(win.id)
    os.launch('qqpanel')
  }, [progress, status, os, win.id])

  const submit = () => {
    if (account !== MY_QQ.number) {
      void os.msgBox({ title: 'QQ2008', icon: 'warning', text: '您输入的帐号或密码不正确，原因可能是：\n1、帐号输入错误；\n2、密码输入错误。\n\n(提示：试试 1033574069)' })
      return
    }
    if (!password) return
    setStage('connecting')
  }

  return (
    <div className="qq-frame qq-login">
      <div className="qq-title" data-drag>
        <span className="qq-title-text" data-drag>
          QQ2008
        </span>
        <button type="button" className="qq-cap qq-cap-min" aria-label="最小化" onClick={() => os.wm.minimize(win.id)} />
        <button type="button" className="qq-cap qq-cap-close" aria-label="关闭" onClick={() => os.wm.close(win.id)} />
      </div>
      <img className="qq-login-banner" src="/qq/img/login_banner.png" width={324} height={47} alt="" data-drag />
      {stage === 'form' ? (
        <form
          className="qq-login-body"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <div className="qq-login-row">
            <label htmlFor="qq-acc">QQ帐号：</label>
            <div className="qq-combo">
              <input id="qq-acc" type="text" list="qq-accounts" value={account} onChange={(e) => setAccount(e.target.value.replace(/\D/g, ''))} />
              <datalist id="qq-accounts">
                {ACCOUNTS.map((a) => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </div>
            <a href="#" className="qq-link" onClick={(e) => e.preventDefault()}>
              申请帐号
            </a>
          </div>
          <div className="qq-login-row">
            <label htmlFor="qq-pwd">QQ密码：</label>
            <div className="qq-combo">
              <input id="qq-pwd" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <img src="/qq/img/security_normal.png" width={16} height={16} alt="" title="安全键盘" />
            </div>
            <a href="#" className="qq-link" onClick={(e) => e.preventDefault()}>
              忘了密码?
            </a>
          </div>
          <div className="qq-login-row qq-login-opts">
            <label htmlFor="qq-status">状态：</label>
            <select id="qq-status" value={status} onChange={(e) => setStatus(e.target.value as QQStatus)}>
              {(['online', 'qme', 'away', 'busy', 'invisible'] as const).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
            <label className="qq-check">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> 记住密码
            </label>
            <label className="qq-check">
              <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> 自动登录
            </label>
          </div>
          <div className="qq-login-actions">
            <button type="button" className="qq-btn" onClick={() => void os.msgBox({ title: 'QQ2008 设置', icon: 'info', text: '网络设置：不使用代理\n登录服务器：自动选择\n\n(这台电脑的网络状况良好)' })}>
              设置
            </button>
            <span />
            <button type="submit" className="qq-btn qq-btn-primary">
              登录
            </button>
          </div>
        </form>
      ) : (
        <div className="qq-login-body qq-connecting">
          <img src="/qq/img/qq-classic.png" width={64} height={64} alt="" className="qq-connect-penguin" />
          <p>正在登录 QQ…</p>
          <div className="qq-connect-bar">
            {Array.from({ length: 6 }, (_, i) => (
              <i key={i} className={i < progress ? 'is-on' : undefined} />
            ))}
          </div>
          <button type="button" className="qq-btn" onClick={() => setStage('form')}>
            取消
          </button>
        </div>
      )}
    </div>
  )
}
