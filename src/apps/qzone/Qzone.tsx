import { useEffect, useState, type ReactNode } from 'react'
import { useStore } from 'zustand'
import { QQ_BUDDIES } from '../../lib/qq-bot'
import { projectSlug } from '../../os/fs/tree'
import { useOs, type AppProps } from '../../os/kernel'
import { renderMessage } from '../qq/emoticons'
import { LevelRow } from '../qq/LevelRow'
import { MY_QQ, qqStore } from '../qq/store'
import { CropIcon } from './farm-art'
import { Icon, SakuraBanner, StarBanner, VipBadge, type QzIcon } from './qzone-art'
import { addComment, CROP_IDS, isRipe, postShuo, signIn, socialStore, toggleLike, today, update } from './social'
import './qzone.css'

type Tab = 'home' | 'blog' | 'album' | 'guestbook' | 'shuo' | 'profile' | 'music'
const TABS: ReadonlyArray<[Tab, string]> = [
  ['home', '主页'],
  ['blog', '日志'],
  ['album', '相册'],
  ['guestbook', '留言板'],
  ['shuo', '说说'],
  ['profile', '个人档'],
  ['music', '音乐'],
]
const ME_AVATAR = '/qq/img/avatar/50.png'
const buddy = (id: string) => QQ_BUDDIES.find((b) => b.id === id)!

interface FeedItem {
  id: string
  name: string
  avatar: string
  vip?: number
  verb: string
  title?: string
  text: string
  when: string
  likes: number
  likers: string[]
  comments: Array<{ name: string; text: string }>
  extra?: ReactNode
  onOpen?: () => void
}

/** Friends' posts — 2008-era 说说 written for this site. */
const FRIEND_POSTS: ReadonlyArray<Omit<FeedItem, 'name' | 'avatar' | 'extra' | 'onOpen'> & { who: string }> = [
  { id: 'f1', who: 'xingkong', vip: 5, verb: '更新了说说', text: '刚把空间背景音乐换成《素颜》，单曲循环到天亮 /色 谁来踩踩～', when: '今天 20:14', likes: 12, likers: ['木兰的少女心', '冷酷王子'], comments: [{ name: '冷酷王子', text: '踩了，记得回踩 /调皮' }] },
  { id: 'f2', who: 'prince', verb: '更新了说说', text: '有些人，一转身就是一辈子。╰つ 寂寞的人总是会用心记住生命中出现过的每一个人。', when: '今天 18:02', likes: 6, likers: ['╭倔强ζ女孩╮'], comments: [] },
  { id: 'f3', who: 'mulan', vip: 3, verb: '在QQ农场', text: '我的草莓熟了！！谁再偷我菜我就放狗了啊 /发怒', when: '今天 16:40', likes: 9, likers: ['星空女神'], comments: [{ name: '上善若水', text: '已偷，谢谢款待 /偷笑' }] },
  { id: 'f4', who: 'juejiang', verb: '修改了签名', text: '(笑看红尘落尽，心依旧…)', when: '昨天 23:58', likes: 3, likers: [], comments: [] },
  { id: 'f5', who: 'ruoshui', verb: '上传了 6 张照片到相册《毕业那天》', text: '青春就像一列火车，我们都是过客。', when: '昨天 21:30', likes: 21, likers: ['星空女神', '温柔小仙女', '冷酷王子'], comments: [{ name: '温柔小仙女', text: '哭了 /流泪' }] },
  { id: 'f6', who: 'fairy', verb: '更新了说说', text: '千千静听 + 劲舞团 + QQ农场 = 完美的周末 /酷', when: '3天前', likes: 15, likers: ['木兰的少女心'], comments: [] },
]

const timeLabel = (at: number) => {
  const d = new Date(at)
  const t = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return today(d) === today() ? `今天 ${t}` : `${d.getMonth() + 1}月${d.getDate()}日 ${t}`
}

/** QQ空间, 2008–2010 style: skinned banner, three columns, 说说 feed, 日志, 相册, 留言板. */
export default function Qzone({ win }: AppProps) {
  const os = useOs()
  const qq = useStore(qqStore)
  const social = useStore(socialStore)
  const [tab, setTab] = useState<Tab>('home')
  const [draft, setDraft] = useState('')
  const [guest, setGuest] = useState('')
  const [reading, setReading] = useState<string | null>(null)
  const [gamesMenu, setGamesMenu] = useState(false)
  const [skinMenu, setSkinMenu] = useState(false)
  const [visitTab, setVisitTab] = useState<'in' | 'out'>('in')
  const [toast, setToast] = useState('')
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000)
    return () => window.clearInterval(id)
  }, [])
  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(''), 2200)
    return () => window.clearTimeout(id)
  }, [toast])

  const go = (t: Tab) => {
    setTab(t)
    setReading(null)
  }
  const ripe = social.plots.filter((p) => isRipe(p, now)).length
  const signed = social.signins.includes(today())
  const month = new Date().getMonth() + 1
  const monthSignins = social.signins.filter((d) => d.split('-')[1] === String(month)).length
  // 日志: blog posts and notes, then the project write-ups (all posts may be drafts).
  const notes = [
    ...os.data.garden.map((g) => ({ slug: g.slug, title: g.title, date: g.date, tags: g.tags, body: g.body, kind: g.type === 'post' ? '日志' : '随笔' })),
    ...os.data.projects.map((p) => ({ slug: `p-${projectSlug(p.title)}`, title: p.title, date: '', tags: p.tags, body: p.body || p.description, kind: '作品手记' })),
  ]
  const posts = notes

  const feed: FeedItem[] = [
    ...social.shuoshuo.map((s) => ({ id: s.id, name: qq.nick, avatar: ME_AVATAR, vip: 7, verb: '发表了说说', text: s.text, when: timeLabel(s.at), likes: 0, likers: [], comments: [] })),
    ...FRIEND_POSTS.slice(0, 2).map((p) => ({ ...p, name: buddy(p.who).name, avatar: buddy(p.who).avatar })),
    ...posts.slice(0, 2).map((g, i) => ({
      id: `blog-${g.slug}`,
      name: qq.nick,
      avatar: ME_AVATAR,
      vip: 7,
      verb: '发表了日志',
      title: g.title,
      text: g.body.replace(/[#>*`_[\]]/g, '').split('\n').filter((l) => l.trim()).slice(0, 2).join(' ').slice(0, 120) + '…',
      when: g.date || '3天前',
      likes: 18 - i * 5,
      likers: ['星空女神', '木兰的少女心'],
      comments: i ? [] : [{ name: '上善若水', text: '写得真好，转走了 /强' }],
      onOpen: () => {
        setTab('blog')
        setReading(g.slug)
      },
    })),
    ...FRIEND_POSTS.slice(2, 4).map((p) => ({ ...p, name: buddy(p.who).name, avatar: buddy(p.who).avatar })),
    ...(social.harvests
      ? [
          {
            id: 'farm-me',
            name: qq.nick,
            avatar: ME_AVATAR,
            vip: 7,
            verb: '在QQ农场',
            text: `辛勤劳作，已经收获了 ${social.harvests} 次作物，仓库里堆满了好东西。`,
            when: '刚刚',
            likes: 4,
            likers: ['冷酷王子'],
            comments: [],
            extra: (
              <button type="button" className="qz-appcard" onClick={() => os.launch('farm')}>
                <span className="qz-appcard-pics">
                  {CROP_IDS.slice(0, 4).map((c) => (
                    <CropIcon key={c} crop={c} size={40} />
                  ))}
                </span>
                <span>
                  <b>QQ农场</b>
                  <em>我也要去种菜 &gt;&gt;</em>
                </span>
              </button>
            ),
          },
        ]
      : []),
    ...os.data.projects.slice(0, 1).map((p) => ({
      id: `album-${p.title}`,
      name: qq.nick,
      avatar: ME_AVATAR,
      vip: 7,
      verb: '上传了照片到相册《我的作品》',
      text: p.description,
      when: '2天前',
      likes: 25,
      likers: ['温柔小仙女', '星空女神', '╭倔强ζ女孩╮'],
      comments: [],
      extra: p.image ? (
        <button type="button" className="qz-photo" onClick={() => os.launch('iexplore', { props: { url: `lewis://projects/${projectSlug(p.title)}`, nonce: Date.now() } })}>
          <img src={p.image} alt={p.title} />
        </button>
      ) : undefined,
    })),
    ...FRIEND_POSTS.slice(4).map((p) => ({ ...p, name: buddy(p.who).name, avatar: buddy(p.who).avatar })),
  ]

  const comment = (id: string, text: string, author: string) => {
    if (!text.trim()) return
    addComment(id, qq.nick, text.trim())
    if (author !== qq.nick) {
      const replies = ['哈哈哈 /偷笑', '谢谢捧场～ /微笑', '你也来啦！ /憨笑', '同感 /强', '晚上QQ聊 /调皮']
      window.setTimeout(() => addComment(id, author, `回复 ${qq.nick}：${replies[Math.floor(Math.random() * replies.length)]}`), 1800)
    }
  }

  const NavItem = ({ icon, label, badge, onClick, on }: { icon: QzIcon; label: string; badge?: string; onClick?: () => void; on?: boolean }) => (
    <button type="button" className={`qz-navitem${on ? ' is-on' : ''}`} onClick={onClick ?? (() => setToast(`${label}：没有新的内容`))}>
      <Icon name={icon} />
      <span>{label}</span>
      {badge && <i>{badge}</i>}
    </button>
  )

  const article = reading ? notes.find((g) => g.slug === reading) : undefined

  return (
    <div className={`qz skin-${social.skin}`}>
      {/* top bar */}
      <div className="qz-top">
        <span className="qz-logo">
          <Icon name="star" size={18} />
          QQ空间
        </span>
        <button type="button" onClick={() => go('home')}>个人中心</button>
        <button type="button" onClick={() => go('home')}>我的主页</button>
        <button type="button" onClick={() => os.launch('qqpanel')}>
          好友<sup>{QQ_BUDDIES.length}</sup>
        </button>
        <span className="qz-skin qz-games">
          <button type="button" aria-expanded={gamesMenu} onClick={() => {setGamesMenu(!gamesMenu);setSkinMenu(false)}}>游戏 ▾</button>
          {gamesMenu && <span className="qz-skin-menu" onKeyDown={e => {if(e.key==='Escape')setGamesMenu(false)}}>
            {([['farm','QQ农场'],['parking','抢车位'],['mole','摩尔庄园']] as const).map(([app,label]) => <button key={app} type="button" onClick={() => {setGamesMenu(false);os.launch(app)}}>{label}</button>)}
          </span>}
        </span>
        <span className="qz-skin">
          <button type="button" onClick={() => {setSkinMenu(v => !v);setGamesMenu(false)}}>装扮 ▾</button>
          {skinMenu && (
            <span className="qz-skin-menu">
              {(['star', 'sakura'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  className={social.skin === k ? 'is-on' : undefined}
                  onClick={() => {
                    update({ skin: k })
                    setSkinMenu(false)
                  }}
                >
                  {k === 'star' ? '★ 星空' : '✿ 樱花'}
                </button>
              ))}
            </span>
          )}
        </span>
        <span className="qz-top-spacer" />
        <button type="button" className="qz-eq" title="背景音乐" onClick={() => os.launch('ttplayer')}>
          <i />
          <i />
          <i />
          <i />
        </button>
        <input className="qz-search" placeholder="用户/游戏/动态" aria-label="搜索" onKeyDown={(e) => e.key === 'Enter' && os.launch('iexplore', { props: { url: 'lewis://google', nonce: Date.now() } })} />
        <img className="qz-top-avatar" src={ME_AVATAR} width={22} height={22} alt="" />
        <span className="qz-top-nick">{qq.nick}</span>
        <button type="button" title="退出" onClick={() => os.wm.close(win.id)}>
          退出
        </button>
      </div>

      <div className="qz-scroll">
        {/* banner */}
        <header className="qz-banner">
          {social.skin === 'star' ? <StarBanner /> : <SakuraBanner />}
          <div className="qz-banner-text">
            <h1>{qq.nick}的QQ空间</h1>
            <p>http://user.qzone.qq.com/{qq.number}</p>
            <span className="qz-banner-note">欢迎来到我的空间 · 来过请留言</span>
          </div>
          <div className="qz-player">
            <Icon name="music" />
            <span className="qz-marquee">
              <span>背景音乐：素颜 — 许嵩 · 千千静听同步播放中</span>
            </span>
            <button type="button" aria-label="播放" onClick={() => os.launch('ttplayer')}>
              ▶
            </button>
          </div>
          <button type="button" className={`qz-like${social.liked.space ? ' is-on' : ''}`} onClick={() => toggleLike('space')} title="赞">
            <Icon name="like" /> {128 + (social.liked.space ? 1 : 0)}
          </button>
        </header>

        {/* avatar plate + tabs */}
        <div className="qz-plate">
          <div className="qz-avatar">
            <img src={ME_AVATAR} width={100} height={100} alt="" />
          </div>
          <div className="qz-who">
            <b>{qq.nick}</b>
            <VipBadge />
            <LevelRow activeDays={MY_QQ.activeDays} />
          </div>
          <nav className="qz-tabs" aria-label="空间栏目">
            {TABS.map(([id, label]) => (
              <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} className={tab === id ? 'is-on' : undefined} onClick={() => go(id)}>
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className={`qz-cols${tab === 'home' ? '' : ' is-single'}`}>
          {tab === 'home' && (
            <aside className="qz-left">
              <div className="qz-box">
                <NavItem icon="feed" label="好友动态" on />
                <NavItem icon="heart" label="特别关心" />
                <NavItem icon="at" label="与我相关" badge={social.feedComments && Object.keys(social.feedComments).length ? String(Object.keys(social.feedComments).length) : undefined} />
                <NavItem icon="calendar" label="那年今日" onClick={() => setToast('2008年的今天：你在空间写下了第一篇日志')} />
                <NavItem icon="apps" label="游戏应用" onClick={() => os.launch('farm')} />
              </div>
              <div className="qz-box">
                <button type="button" className="qz-navitem qz-app" onClick={() => os.launch('farm')}>
                  <img src={`data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="#5aae2a"/><path d="M3 12h10M5 12V8M8 12V6M11 12V8" stroke="#fff" stroke-width="1.6"/><circle cx="8" cy="5" r="2" fill="#ffd23a"/></svg>')}`} width={16} height={16} alt="" />
                  <span>QQ农场</span>
                  {ripe > 0 && <i>{ripe}</i>}
                </button>
                <button type="button" className="qz-navitem qz-app" onClick={() => os.launch('parking')}>
                  <img src={`data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="#2a6ad8"/><text x="8" y="12.5" font-size="11" font-weight="700" text-anchor="middle" fill="#fff" font-family="Tahoma">P</text></svg>')}`} width={16} height={16} alt="" />
                  <span>抢车位</span>
                  {social.parked.length > 0 && <i>{social.parked.length}</i>}
                </button>
                <NavItem icon="apps" label="摩尔庄园" onClick={() => os.launch('mole')} />
                <NavItem icon="gift" label="礼物" onClick={() => setToast('星空女神 送了你一朵玫瑰 🌹')} />
                <NavItem icon="music" label="音乐盒" onClick={() => go('music')} />
                <button type="button" className="qz-more" onClick={() => os.launch('farm')}>
                  我的全部游戏应用 &gt;&gt;
                </button>
              </div>
            </aside>
          )}

          <main className="qz-main">
            {tab === 'home' && (
              <>
                <form
                  className="qz-compose qz-box"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!draft.trim()) return
                    postShuo(draft.trim())
                    setDraft('')
                    setToast('发表成功')
                    os.sound('click')
                  }}
                >
                  <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="说点什么吧…" rows={2} aria-label="说说内容" />
                  <div className="qz-compose-bar">
                    {['/微笑', '/偷笑', '/色', '/酷', '/流泪'].map((f) => (
                      <button key={f} type="button" className="qz-facebtn" title={f} onClick={() => setDraft((d) => d + f)}>
                        {renderMessage(f)}
                      </button>
                    ))}
                    <button type="button" className="qz-iconbtn" title="照片" onClick={() => go('album')}>
                      <Icon name="camera" size={16} />
                    </button>
                    <button type="button" className="qz-iconbtn" title="链接" onClick={() => setDraft((d) => `${d} http://lewisliu.space`)}>
                      <Icon name="link" size={16} />
                    </button>
                    <button type="submit" className="qz-post">发表</button>
                  </div>
                </form>
                <div className="qz-feedhead qz-box">
                  <b>全部动态 ▾</b>
                  <button type="button" className="qz-iconbtn" title="刷新" onClick={() => setToast('已是最新动态')}>
                    <Icon name="refresh" size={16} />
                  </button>
                </div>
                {feed.map((f) => (
                  <FeedCard key={f.id} item={f} liked={Boolean(social.liked[f.id])} extraComments={social.feedComments[f.id] ?? []} onLike={() => toggleLike(f.id)} onComment={(t) => comment(f.id, t, f.name)} me={qq.nick} />
                ))}
                <p className="qz-end">— 没有更多动态了 —</p>
              </>
            )}

            {tab === 'blog' &&
              (article ? (
                <article className="qz-box qz-article">
                  <button type="button" className="qz-back" onClick={() => setReading(null)}>
                    &lt;&lt; 返回日志列表
                  </button>
                  <h2>{article.title}</h2>
                  <p className="qz-meta">
                    {article.date ? `${article.date} · ` : ''}分类：{article.tags.join(' / ') || '个人日记'} · 阅读(213) · 评论({(social.feedComments[`blog-${article.slug}`] ?? []).length})
                  </p>
                  <div className="qz-article-body">
                    {article.body
                      .split(/\n{2,}/)
                      .filter((p) => p.trim())
                      .map((para, i) =>
                        /^#+\s/.test(para) ? <h3 key={i}>{para.replace(/^#+\s/, '')}</h3> : <p key={i}>{para.replace(/[*`_]/g, '')}</p>,
                      )}
                  </div>
                  <CommentBox id={`blog-${article.slug}`} comments={social.feedComments[`blog-${article.slug}`] ?? []} onComment={(t) => comment(`blog-${article.slug}`, t, '星空女神')} />
                </article>
              ) : (
                <section className="qz-box">
                  <h2 className="qz-h">日志 ({notes.length})</h2>
                  <ul className="qz-bloglist">
                    {notes.map((g) => (
                      <li key={g.slug}>
                        <button type="button" onClick={() => setReading(g.slug)}>
                          {g.title}
                        </button>
                        <span>{g.date}</span>
                        <em>{g.kind}</em>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}

            {tab === 'album' && (
              <section className="qz-box">
                <h2 className="qz-h">相册《我的作品》 ({os.data.projects.length})</h2>
                <div className="qz-album">
                  {os.data.projects.map((p) => (
                    <button key={p.title} type="button" className="qz-polaroid" onClick={() => os.launch('iexplore', { props: { url: `lewis://projects/${projectSlug(p.title)}`, nonce: Date.now() } })}>
                      {p.image ? <img src={p.image} alt="" /> : <span className="qz-noimg">{p.title.slice(0, 1)}</span>}
                      <b>{p.title}</b>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {tab === 'guestbook' && (
              <section className="qz-box">
                <h2 className="qz-h">留言板 ({social.guestbook.length})</h2>
                <form
                  className="qz-compose"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!guest.trim()) return
                    update({ guestbook: [{ id: `g${Date.now()}`, name: qq.nick, text: guest.trim(), at: Date.now() }, ...social.guestbook] })
                    setGuest('')
                    os.sound('click')
                  }}
                >
                  <textarea value={guest} onChange={(e) => setGuest(e.target.value)} placeholder="踩踩～留下你的足迹 /微笑" rows={2} aria-label="留言内容" />
                  <div className="qz-compose-bar">
                    <button type="submit" className="qz-post">发表留言</button>
                  </div>
                </form>
                <ol className="qz-guest">
                  {social.guestbook.map((g, i) => {
                    const b = QQ_BUDDIES.find((x) => x.name === g.name)
                    return (
                      <li key={g.id}>
                        <img src={b?.avatar ?? ME_AVATAR} width={40} height={40} alt="" />
                        <div>
                          <p className="qz-guest-head">
                            <b>{g.name}</b>
                            <span>第 {social.guestbook.length - i} 楼</span>
                            <time>{timeLabel(g.at)}</time>
                          </p>
                          <p>{renderMessage(g.text)}</p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </section>
            )}

            {tab === 'shuo' && (
              <section className="qz-box">
                <h2 className="qz-h">我的说说 ({social.shuoshuo.length})</h2>
                {social.shuoshuo.length ? (
                  social.shuoshuo.map((s) => (
                    <div key={s.id} className="qz-shuo">
                      <p>{renderMessage(s.text)}</p>
                      <time>{timeLabel(s.at)}</time>
                    </div>
                  ))
                ) : (
                  <p className="qz-end">还没有说说，回主页写一条吧。</p>
                )}
              </section>
            )}

            {tab === 'profile' && (
              <section className="qz-box">
                <h2 className="qz-h">个人档</h2>
                <table className="qz-profile">
                  <tbody>
                    <tr><th>昵称</th><td>{qq.nick}</td></tr>
                    <tr><th>QQ</th><td>{qq.number}</td></tr>
                    <tr><th>生日</th><td>1997年 · 属牛</td></tr>
                    <tr><th>所在地</th><td>广东 深圳</td></tr>
                    <tr><th>个性签名</th><td>{renderMessage(qq.signature)}</td></tr>
                    <tr><th>擅长</th><td>{os.data.skills.flatMap((s) => s.items).slice(0, 10).join('、')}</td></tr>
                    <tr><th>个人说明</th><td className="qz-about">{os.data.about.slice(0, 400)}</td></tr>
                    <tr><th>联系</th><td><a href={`mailto:${os.data.contact.email}`}>{os.data.contact.email}</a></td></tr>
                  </tbody>
                </table>
              </section>
            )}

            {tab === 'music' && (
              <section className="qz-box">
                <h2 className="qz-h">音乐盒</h2>
                <ol className="qz-songs">
                  {['素颜 — 许嵩', '晴天 — 周杰伦', '江南 — 林俊杰', '遇见 — 孙燕姿', '倔强 — 五月天', '不想长大 — S.H.E'].map((s, i) => (
                    <li key={s}>
                      <span>{String(i + 1).padStart(2, '0')}</span>
                      <b>{s}</b>
                      <button type="button" className="qz-iconbtn" onClick={() => os.launch('ttplayer')} title="用千千静听播放">
                        ▶
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </main>

          {tab === 'home' && (
            <aside className="qz-right">
              <div className="qz-box qz-sign">
                <div className="qz-sign-date">
                  <span>
                    {String(month).padStart(2, '0')}.{String(new Date().getDate()).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    disabled={signed}
                    onClick={() => {
                      if (signIn()) {
                        setToast('签到成功，农场金币 +5')
                        os.sound('tada')
                      }
                    }}
                  >
                    {signed ? '已签到' : '签到'}
                  </button>
                </div>
                <div className="qz-sign-count">
                  <span>本月签到次数</span>
                  <b>{monthSignins}次</b>
                </div>
              </div>

              <div className="qz-box qz-farmwidget">
                <p className="qz-h2">我的农场</p>
                <button type="button" onClick={() => os.launch('farm')}>
                  <span className="qz-appcard-pics">
                    {(CROP_IDS.filter((c) => social.barn[c]).slice(0, 3).length ? CROP_IDS.filter((c) => social.barn[c]).slice(0, 3) : CROP_IDS.slice(0, 3)).map((c) => (
                      <CropIcon key={c} crop={c} size={34} />
                    ))}
                  </span>
                  <span>
                    {ripe ? <b className="qz-hot">{ripe} 块地成熟了，快去收！</b> : <b>金币 {social.coins}</b>}
                    <em>{CROP_IDS.reduce((n, c) => n + (social.barn[c] ?? 0), 0)} 个作物在仓库 · 去农场 &gt;&gt;</em>
                  </span>
                </button>
              </div>

              <div className="qz-box">
                <p className="qz-visit-tabs">
                  <button type="button" className={visitTab === 'in' ? 'is-on' : undefined} onClick={() => setVisitTab('in')}>
                    谁看过我
                  </button>
                  <button type="button" className={visitTab === 'out' ? 'is-on' : undefined} onClick={() => setVisitTab('out')}>
                    我看过谁
                  </button>
                </p>
                <ul className="qz-visitors">
                  {(visitTab === 'in' ? QQ_BUDDIES.slice(0, 6) : QQ_BUDDIES.slice(2, 6)).map((b, i) => (
                    <li key={b.id} title={b.name}>
                      <img src={b.avatar} width={40} height={40} alt="" />
                      <span>{b.name}</span>
                      <time>{visitTab === 'in' ? `${20 - i}:${String(14 + i * 7).padStart(2, '0')}` : '昨天'}</time>
                    </li>
                  ))}
                </ul>
                <p className="qz-views">
                  今日浏览 <b>{23 + social.signins.length}</b>　总浏览 <b>{19970 + social.harvests * 3 + social.guestbook.length}</b>
                </p>
              </div>

              <div className="qz-box qz-gifts">
                <p className="qz-h2">礼物</p>
                <p>
                  <span title="星空女神 送的玫瑰">🌹</span>
                  <span title="冷酷王子 送的蛋糕">🎂</span>
                  <span title="木兰的少女心 送的小熊">🧸</span>
                </p>
              </div>
            </aside>
          )}
        </div>
        <footer className="qz-foot">
          <span>QQ空间 for Lewis 2000 · 本地离线版 · 留言和说说只保存在这台电脑上</span>
        </footer>
      </div>
      {toast && <div className="qz-toast">{toast}</div>}
    </div>
  )
}

function CommentBox({ id, comments, onComment }: { id: string; comments: Array<{ name: string; text: string }>; onComment: (text: string) => void }) {
  const [text, setText] = useState('')
  return (
    <div className="qz-comments">
      {comments.map((c, i) => (
        <p key={`${id}-${i}`}>
          <b>{c.name}</b>：{renderMessage(c.text)}
        </p>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onComment(text)
          setText('')
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="我也说一句" aria-label="评论" />
        <button type="submit" className="qz-post qz-post--sm">评论</button>
      </form>
    </div>
  )
}

function FeedCard({ item, liked, extraComments, onLike, onComment, me }: { item: FeedItem; liked: boolean; extraComments: Array<{ name: string; text: string }>; onLike: () => void; onComment: (text: string) => void; me: string }) {
  const likers = liked ? [me, ...item.likers] : item.likers
  const count = item.likes + (liked ? 1 : 0)
  return (
    <article className="qz-box qz-feed">
      <img className="qz-feed-avatar" src={item.avatar} width={44} height={44} alt="" />
      <div className="qz-feed-body">
        <p className="qz-feed-head">
          <b>{item.name}</b>
          {item.vip ? <VipBadge level={item.vip} /> : null}
          <span>{item.verb}</span>
        </p>
        {item.title && (
          <button type="button" className="qz-feed-title" onClick={item.onOpen}>
            《{item.title}》
          </button>
        )}
        <p className="qz-feed-text">{renderMessage(item.text)}</p>
        {item.extra}
        <p className="qz-feed-foot">
          <time>{item.when}</time>
          <span className="qz-feed-acts">
            <button type="button" className={liked ? 'is-on' : undefined} onClick={onLike}>
              <Icon name="like" /> 赞{count ? `(${count})` : ''}
            </button>
            <button type="button" onClick={() => document.getElementById(`c-${item.id}`)?.focus()}>
              <Icon name="comment" /> 评论
            </button>
            <button type="button">
              <Icon name="share" /> 转发
            </button>
          </span>
        </p>
        {likers.length > 0 && (
          <p className="qz-likers">
            <Icon name="like" /> {likers.slice(0, 3).join('、')}
            {count > 3 ? ` 等 ${count} 人` : ''}觉得很赞
          </p>
        )}
        {(item.comments.length > 0 || extraComments.length > 0) && (
          <div className="qz-comments">
            {[...item.comments, ...extraComments].map((c, i) => (
              <p key={i}>
                <b>{c.name}</b>：{renderMessage(c.text)}
              </p>
            ))}
          </div>
        )}
        <form
          className="qz-reply"
          onSubmit={(e) => {
            e.preventDefault()
            const input = e.currentTarget.elements.namedItem('t') as HTMLInputElement
            onComment(input.value)
            input.value = ''
          }}
        >
          <input id={`c-${item.id}`} name="t" placeholder="我也说一句" aria-label="评论" />
        </form>
      </div>
    </article>
  )
}
