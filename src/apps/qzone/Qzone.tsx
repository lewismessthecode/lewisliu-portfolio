import { useState } from 'react'
import { useStore } from 'zustand'
import { useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import { LevelRow } from '../qq/LevelRow'
import { MY_QQ, qqStore } from '../qq/store'
import { socialStore, update } from './social'
import './qzone.css'

/** QQ空间 2008-style personal space: feed, guestbook, apps (farm, parking). */
export default function Qzone({ win }: AppProps) {
  const os = useOs()
  const qq = useStore(qqStore)
  const social = useStore(socialStore)
  const [nav, setNav] = useState<'home' | 'guestbook'>('home')
  const [draft, setDraft] = useState('')

  const feed = [
    ...os.data.garden.slice(0, 4).map((g) => ({ id: g.slug, title: g.title, text: g.body.split('\n').filter(Boolean)[0] ?? '', at: g.date })),
    { id: 'farm', title: 'QQ农场', text: `收获了 ${social.harvests} 次作物，金币 ${social.coins}。`, at: '' },
    { id: 'park', title: '抢车位', text: `停过 ${social.parks} 次车。`, at: '' },
    ...os.data.projects.slice(0, 3).map((p) => ({ id: p.title, title: p.title, text: p.description, at: '' })),
  ]

  const post = () => {
    const text = draft.trim()
    if (!text) return
    update({ guestbook: [{ id: `g${Date.now()}`, name: qq.nick, text, at: Date.now() }, ...social.guestbook] })
    setDraft('')
    os.sound('click')
  }

  return (
    <div className="qz">
      <MenuBar
        menus={[
          { label: '&File', items: [{ label: '打开我的农场', onSelect: () => os.launch('farm') }, { label: '打开抢车位', icon: 'car', onSelect: () => os.launch('parking') }, 'sep', { label: '&Close', onSelect: () => os.wm.close(win.id) }] },
          { label: '&Help', items: [{ label: '&About QQ空间', onSelect: () => void os.msgBox({ title: 'QQ空间', icon: 'info', text: 'QQ空间 for Lewis 2000\n\n一个不需要登录的本地空间：说说来自你的博客，留言保存在这台电脑上。' }) }] },
        ]}
      />
      <div className="qz-scroll">
        <header className="qz-banner">
          <img className="qz-avatar" src="/qq/img/avatar/50.png" width={56} height={56} alt="" />
          <div className="qz-title">
            <h1>{qq.nick} 的QQ空间</h1>
            <p>
              <LevelRow activeDays={MY_QQ.activeDays} /> <span>活跃 {MY_QQ.activeDays} 天</span>
            </p>
          </div>
          <div className="qz-coins" title="金币">
            <b>{social.coins}</b> 金币
          </div>
        </header>
        <div className="qz-body">
          <nav className="qz-nav" aria-label="空间导航">
            <button type="button" className={nav === 'home' ? 'is-on' : ''} onClick={() => setNav('home')}>主页</button>
            <button type="button" className={nav === 'guestbook' ? 'is-on' : ''} onClick={() => setNav('guestbook')}>留言板</button>
            <p className="qz-nav-title">我的应用</p>
            <button type="button" onClick={() => os.launch('farm')}>🌱 QQ农场</button>
            <button type="button" onClick={() => os.launch('parking')}>🚗 抢车位</button>
            <button type="button" onClick={() => os.launch('qqpanel')}>企鹅好友</button>
            <button type="button" onClick={() => os.launch('iexplore')}>个人主页</button>
          </nav>
          <main className="qz-main">
            {nav === 'home' ? (
              <>
                <section className="qz-card">
                  <h2>好友动态</h2>
                  <ul className="qz-feed">
                    {feed.map((f) => (
                      <li key={f.id}>
                        <b>{f.title}</b>
                        {f.at && <span className="qz-date">{f.at}</span>}
                        <p>{f.text}</p>
                      </li>
                    ))}
                  </ul>
                </section>
                <section className="qz-card">
                  <h2>最近访客</h2>
                  <ul className="qz-visitors">
                    {['星空女神', '木兰的少女心', '冷酷王子', '╭倔强ζ女孩╮'].map((n, i) => (
                      <li key={n}>
                        <img src={`/qq/img/avatar/${[1, 2, 20, 30][i]}.png`} width={32} height={32} alt="" />
                        {n}
                      </li>
                    ))}
                  </ul>
                </section>
              </>
            ) : (
              <section className="qz-card">
                <h2>留言板（{social.guestbook.length}）</h2>
                <form
                  className="qz-guest-form"
                  onSubmit={(e) => {
                    e.preventDefault()
                    post()
                  }}
                >
                  <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="说点什么吧，牧草和硬币都欢迎 /微笑" rows={2} aria-label="留言内容" />
                  <button type="submit" className="btn">发表</button>
                </form>
                <ul className="qz-guest">
                  {social.guestbook.map((g) => (
                    <li key={g.id}>
                      <b>{g.name}</b>
                      <span className="qz-date">{new Date(g.at).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                      <p>{g.text}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
