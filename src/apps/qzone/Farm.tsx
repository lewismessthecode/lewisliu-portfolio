import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { useStore } from 'zustand'
import { QQ_BUDDIES } from '../../lib/qq-bot'
import { useOs, type AppProps } from '../../os/kernel'
import { qqStore } from '../qq/store'
import { Backdrop, Bugs, Crop, CropIcon, DRAW_ORDER, FieldBed, SceneDefs, Soil, tileCenter, ToolIcon, VIEW_H, VIEW_W, Weeds, diamond, TA, TB, type ToolId } from './farm-art'
import {
  buySeed,
  clearPest,
  CROP_IDS,
  CROPS,
  expForLevel,
  farmLevel,
  friendPlots,
  harvest,
  helpFriend,
  hoe,
  isDry,
  isRipe,
  isWatered,
  pestsVisible,
  plant,
  remaining,
  sell,
  sellAll,
  simulateThieves,
  socialStore,
  stage,
  stealFrom,
  water,
  type CropId,
  type Plot,
  type Result,
} from './social'
import './farm.css'

const FRIENDS = QQ_BUDDIES.filter((b) => b.group === 'friends').slice(0, 6)
const TOOLS: ReadonlyArray<{ id: ToolId; label: string }> = [
  { id: 'hand', label: '收获 / 摘取' },
  { id: 'hoe', label: '铲除枯萎作物' },
  { id: 'seed', label: '播种' },
  { id: 'water', label: '浇水' },
  { id: 'weed', label: '除草' },
  { id: 'bug', label: '杀虫' },
]
type Float = { id: number; x: number; y: number; text: string; bad?: boolean }
type Panel = 'none' | 'shop' | 'barn' | 'log' | 'bag'

const fmt = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return s >= 60 ? `${Math.floor(s / 60)}分${String(s % 60).padStart(2, '0')}秒` : `${s}秒`
}
/** A friend's farm level is derived from their QQ active days (stable per friend). */
const friendLevel = (days: number) => Math.max(3, Math.min(48, Math.floor(days / 40)))

/** QQ农场-style farm (original art): field, tools, seed shop, warehouse and friends to steal from. */
export default function Farm({ win }: AppProps) {
  const os = useOs()
  const social = useStore(socialStore)
  const nick = useStore(qqStore, (s) => s.nick)
  const [now, setNow] = useState(Date.now())
  const [tool, setTool] = useState<ToolId>('hand')
  const [seed, setSeed] = useState<CropId>('wheat')
  const [panel, setPanel] = useState<Panel>('none')
  const [visit, setVisit] = useState<string | null>(null)
  const [hot, setHot] = useState<number | null>(null)
  const [floats, setFloats] = useState<Float[]>([])
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null)
  const [showFriends, setShowFriends] = useState(() => typeof window === 'undefined' || window.innerWidth >= 620)
  const [friendFilter, setFriendFilter] = useState<'all' | 'ripe'>('all')
  const [toast, setToast] = useState('')
  const floatId = useRef(0)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const id = window.setInterval(() => {
      const t = Date.now()
      setNow(t)
      simulateThieves(t, FRIENDS.map((f) => f.name))
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(''), 2600)
    return () => window.clearTimeout(id)
  }, [toast])

  const ranks = FRIENDS.map(f => ({ f, rank: friendLevel(f.activeDays ?? 0), ripe: friendPlots(f.id, now).filter(p => isRipe(p, now) && !p.stolen).length }))
    .filter(({ ripe }) => friendFilter === 'all' || ripe > 0).sort((a, b) => b.rank - a.rank)
  const friend = visit ? FRIENDS.find((f) => f.id === visit) : undefined
  const plots: Plot[] = friend ? friendPlots(friend.id, now) : social.plots
  const level = farmLevel(social.exp)
  const lvFloor = expForLevel(level)
  const lvNext = expForLevel(level + 1)

  const pop = (i: number, r: Result) => {
    const { x, y } = tileCenter(i)
    const id = ++floatId.current
    const lines = r.ok && r.exp ? [r.text, `经验 +${r.exp}`] : [r.text]
    setFloats((f) => [...f, ...lines.map((text, k) => ({ id: id * 10 + k, x, y: y - 30 - k * 16, text, bad: !r.ok }))])
    window.setTimeout(() => setFloats((f) => f.filter((p) => Math.floor(p.id / 10) !== id)), 1500)
    if (r.ok) os.sound('click')
  }

  const act = (i: number) => {
    const p = plots[i]
    if (friend) {
      if (tool === 'hand') {
        const r = stealFrom(friend.id, friend.name, i)
        pop(i, r)
        if (r.ok) os.sound('tada')
        return
      }
      if ((tool === 'weed' && p.weeds) || (tool === 'bug' && p.bugs) || (tool === 'water' && p.crop && !isRipe(p, now))) return pop(i, helpFriend(friend.name))
      return pop(i, { ok: false, text: '这是好友的地，只能帮忙或者偷菜哦' })
    }
    let r: Result
    switch (tool) {
      case 'hand':
        if (p.withered) r = { ok: false, text: '枯萎了，用锄头铲掉吧' }
        else if (!p.crop) r = { ok: false, text: '空地，选种子种点什么吧' }
        else r = harvest(i)
        if (r.ok) os.sound('tada')
        break
      case 'hoe':
        r = hoe(i)
        break
      case 'seed':
        r = plant(i, seed)
        break
      case 'water':
        r = water(i)
        break
      case 'weed':
        r = clearPest(i, 'weeds')
        break
      case 'bug':
        r = clearPest(i, 'bugs')
        break
    }
    pop(i, r)
  }

  const harvestAll = () => {
    let n = 0
    social.plots.forEach((p, i) => {
      if (isRipe(p, now)) {
        const r = harvest(i)
        if (r.ok) {
          n++
          pop(i, r)
        }
      }
    })
    setToast(n ? `一键收获了 ${n} 块地` : '没有成熟的作物')
  }

  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setCursor({ x: e.clientX - r.left, y: e.clientY - r.top })
  }

  const hotPlot = hot !== null ? plots[hot] : undefined
  const hotCenter = hot !== null ? tileCenter(hot) : undefined
  const bag = CROP_IDS.filter((c) => (social.seeds[c] ?? 0) > 0)
  const barnTotal = CROP_IDS.reduce((n, c) => n + (social.barn[c] ?? 0), 0)

  const tip = (p: Plot): string[] => {
    if (p.withered) return ['枯萎的秸秆', '用锄头铲掉才能再种']
    if (!p.crop) return ['空地', friend ? '' : '选择种子后点击播种']
    const info = CROPS[p.crop]
    const lines = [info.name + (p.stolen ? '（被偷过）' : '')]
    if (isRipe(p, now)) lines.push(friend ? (p.stolen ? '已经偷过了' : '成熟了！快偷！') : `已成熟，可收获 ${Math.max(1, info.yield - (p.weeds ?? 0) - (p.bugs ?? 0) - (p.stolenN ?? 0))} 个`)
    else lines.push(`距离成熟：${fmt(remaining(p, now))}`)
    const s: string[] = []
    if (pestsVisible(p, now) && p.weeds) s.push(`杂草×${p.weeds}`)
    if (pestsVisible(p, now) && p.bugs) s.push(`虫子×${p.bugs}`)
    if (isDry(p, now)) s.push('干旱')
    if (s.length) lines.push(s.join('  '))
    return lines
  }

  return (
    <div className="fm" onContextMenu={(e) => e.preventDefault()}>
      <div
        ref={stageRef}
        className={`fm-stage tool-${tool}`}
        onPointerMove={move}
        onPointerLeave={() => {
          setCursor(null)
          setHot(null)
        }}
      >
        <svg className="fm-scene" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio="xMidYMid slice" role="group" aria-label={friend ? `${friend.name} 的农场` : '我的农场'}>
          <SceneDefs />
          <Backdrop visiting={Boolean(friend)} sign={friend ? ['偷菜请小心', '主人家有狗'] : ['偷来的菜', '总是要还的']} />
          <FieldBed />
          {DRAW_ORDER.map((i) => {
            const p = plots[i]
            const { x, y } = tileCenter(i)
            const soil = isDry(p, now) ? 'dry' : p.crop && isWatered(p) && !isRipe(p, now) ? 'wet' : 'normal'
            return (
              <g key={i}>
                <Soil x={x} y={y} state={soil} hot={hot === i} />
                {p.crop && <Crop crop={p.crop} stage={stage(p, now)} withered={p.withered} x={x} y={y} />}
                {pestsVisible(p, now) && p.weeds ? <Weeds x={x} y={y} n={p.weeds} /> : null}
                {pestsVisible(p, now) && p.bugs ? <Bugs x={x} y={y} n={p.bugs} /> : null}
              </g>
            )
          })}
          {/* hit areas on top so crops never block clicks */}
          {DRAW_ORDER.map((i) => {
            const { x, y } = tileCenter(i)
            return (
              <path
                key={`hit${i}`}
                className="fm-hit"
                d={diamond(x, y - 6, TA, TB + 8)}
                role="button"
                tabIndex={panel === 'none' ? 0 : -1}
                onFocus={() => setHot(i)}
                onBlur={() => setHot(null)}
                onKeyDown={e => {if(e.key==='Enter' || e.key===' ') {e.preventDefault();act(i)}}}
                onPointerEnter={() => setHot(i)}
                onClick={() => act(i)}
                aria-label={`第 ${i + 1} 块地：${tip(plots[i]).filter(Boolean).join('，')}`}
              />
            )
          })}
          {hotPlot && hotCenter && (
            <g className="fm-tip" transform={`translate(${Math.min(VIEW_W - 170, hotCenter.x + 30)} ${Math.max(10, hotCenter.y - 90)})`} pointerEvents="none">
              <rect width="150" height={16 + tip(hotPlot).filter(Boolean).length * 16} rx="5" fill="#fffbe0" stroke="#b08a40" />
              {tip(hotPlot)
                .filter(Boolean)
                .map((line, k) => (
                  <text key={k} x="10" y={20 + k * 16} fontSize="12" fontWeight={k ? 400 : 700} fill={k ? '#6a4a1a' : '#3a2a0a'}>
                    {line}
                  </text>
                ))}
            </g>
          )}
          {floats.map((f) => (
            <text key={f.id} className={`fm-float${f.bad ? ' is-bad' : ''}`} x={f.x} y={f.y} textAnchor="middle">
              {f.text}
            </text>
          ))}
        </svg>

        {/* player card */}
        <div className="fm-player">
          <img src={friend ? friend.avatar : '/qq/img/avatar/50.png'} width={44} height={44} alt="" />
          <div className="fm-player-info">
            <b>{friend ? friend.name : nick}</b>
            {friend ? (
              <span className="fm-visiting">正在参观TA的农场</span>
            ) : (
              <>
                <span className="fm-exp" title={`经验 ${social.exp - lvFloor} / ${lvNext - lvFloor}`}>
                  <i style={{ width: `${Math.round(((social.exp - lvFloor) / (lvNext - lvFloor)) * 100)}%` }} />
                  <em>
                    {social.exp - lvFloor}/{lvNext - lvFloor}
                  </em>
                </span>
                <span className="fm-coins">
                  <ToolIcon tool="coin" size={14} /> 金币 {social.coins}
                </span>
              </>
            )}
          </div>
          <span className="fm-level" title="农场等级">
            {friend ? friendLevel(friend.activeDays ?? 0) : level}
          </span>
        </div>

        {/* top-right buildings */}
        <div className="fm-topbar">
          {friend ? (
            <button type="button" className="fm-iconbtn" onClick={() => setVisit(null)} title="回我的农场">
              <ToolIcon tool="home" />
              <span>回家</span>
            </button>
          ) : (
            <>
              <button type="button" className="fm-iconbtn" onClick={() => setPanel(panel === 'shop' ? 'none' : 'shop')} title="种子商店">
                <ToolIcon tool="shop" />
                <span>商店</span>
              </button>
              <button type="button" className="fm-iconbtn" onClick={() => setPanel(panel === 'barn' ? 'none' : 'barn')} title="仓库">
                <ToolIcon tool="barn" />
                <span>仓库{barnTotal ? `(${barnTotal})` : ''}</span>
              </button>
            </>
          )}
          <button type="button" className="fm-iconbtn" onClick={() => setPanel(panel === 'log' ? 'none' : 'log')} title="农场日志">
            <ToolIcon tool="log" />
            <span>日志</span>
          </button>
          <button type="button" className={`fm-iconbtn${showFriends ? ' is-on' : ''}`} onClick={() => setShowFriends((v) => !v)} title="好友">
            <ToolIcon tool="friends" />
            <span>好友</span>
          </button>
          <button type="button" className="fm-iconbtn" onClick={() => os.launch('qzone')} title="QQ空间">
            <ToolIcon tool="home" />
            <span>空间</span>
          </button>
        </div>

        {/* friends rail */}
        {showFriends && (
          <aside className="fm-friends" aria-label="好友农场">
            <div className="fm-rank-title">好友排行 <button type="button" aria-label="收起好友排行" onClick={() => setShowFriends(false)}>×</button></div>
            <div className="fm-rank-tabs">
              <button type="button" aria-pressed={friendFilter === 'all'} onClick={() => setFriendFilter('all')}>全部</button>
              <button type="button" aria-pressed={friendFilter === 'ripe'} onClick={() => setFriendFilter('ripe')}>可摘取</button>
            </div>
            <ul>
              {friendFilter === 'all' ? <li className={!friend ? 'is-on' : ''}>
                <button type="button" onClick={() => {setVisit(null);setPanel('none')}} aria-current={!friend ? 'true' : undefined}>
                  <img src="/qq/img/avatar/50.png" width={26} height={26} alt="" /><span><b>我的农场</b><small>等级 {level}</small></span>
                </button>
              </li> : null}
              {!ranks.length && <li className="fm-rank-empty">暂时没有可摘取的作物</li>}
              {ranks.map(({f,rank,ripe}) => (
                  <li key={f.id} className={visit === f.id ? 'is-on' : ''}>
                    <button type="button" aria-current={visit === f.id ? 'true' : undefined} onClick={() => {
                      setVisit(f.id);setTool('hand');setPanel('none');if ((stageRef.current?.clientWidth ?? 1000)<620)setShowFriends(false)
                    }} title={`${f.name}：${ripe} 块地可摘取`}>
                      <img src={f.avatar} width={26} height={26} alt="" />
                      <span><b>{f.name}</b><small>等级 {rank}</small></span>
                      {ripe > 0 && <strong aria-label={`${ripe} 块地可摘取`}>{ripe}</strong>}
                    </button>
                  </li>
                ))}
            </ul>
          </aside>
        )}

        {/* bottom tool bar */}
        <div className="fm-toolbar" role="toolbar" aria-label="农具">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={tool === t.id ? 'is-on' : undefined}
              title={t.id === 'seed' ? `播种：${CROPS[seed].name}（剩 ${social.seeds[seed] ?? 0}）` : t.label}
              aria-label={t.label}
              aria-pressed={tool === t.id}
              onClick={() => {
                setTool(t.id)
                if (t.id === 'seed' && !friend) setPanel(panel === 'bag' ? 'none' : 'bag')
              }}
            >
              <ToolIcon tool={t.id} />
              {t.id === 'seed' && <span className="fm-badge">{social.seeds[seed] ?? 0}</span>}
            </button>
          ))}
          {!friend && (
            <button type="button" className="fm-wide" onClick={harvestAll} title="一键收获所有成熟作物">
              一键收获
            </button>
          )}
        </div>

        {/* bottom-left arrow sign → 抢车位 */}
        <button type="button" className="fm-arrow" onClick={() => os.launch('parking')} title="去抢车位">
          抢车位
        </button>

        {cursor && hot !== null && (
          <span className="fm-cursor" style={{ left: cursor.x, top: cursor.y }} aria-hidden="true">
            <ToolIcon tool={tool} size={34} />
          </span>
        )}

        {toast && <div className="fm-toast">{toast}</div>}

        {panel === 'bag' && (
          <div className="fm-panel fm-bag" role="dialog" aria-label="背包">
            <header>
              我的背包 <button type="button" onClick={() => setPanel('none')} aria-label="关闭">×</button>
            </header>
            {bag.length ? (
              <div className="fm-grid">
                {bag.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={seed === c ? 'is-on' : undefined}
                    onClick={() => {
                      setSeed(c)
                      setTool('seed')
                      setPanel('none')
                    }}
                  >
                    <CropIcon crop={c} size={36} />
                    <span>{CROPS[c].name}</span>
                    <em>×{social.seeds[c]}</em>
                  </button>
                ))}
              </div>
            ) : (
              <p className="fm-empty">
                背包里没有种子了。
                <button type="button" className="fm-btn" onClick={() => setPanel('shop')}>
                  去商店买
                </button>
              </p>
            )}
          </div>
        )}

        {panel === 'shop' && (
          <div className="fm-panel fm-shop" role="dialog" aria-label="种子商店">
            <header>
              种子商店 <span className="fm-panel-coins">金币 {social.coins}</span>
              <button type="button" onClick={() => setPanel('none')} aria-label="关闭">×</button>
            </header>
            <div className="fm-grid">
              {CROP_IDS.map((c) => {
                const info = CROPS[c]
                const locked = level < info.level
                return (
                  <div key={c} className={`fm-item${locked ? ' is-locked' : ''}`}>
                    <CropIcon crop={c} size={44} />
                    <b>{info.name}</b>
                    <span>{info.seed} 金币</span>
                    <span>
                      {fmt(info.ms)} · 产 {info.yield}
                    </span>
                    {locked ? (
                      <em>{info.level} 级解锁</em>
                    ) : (
                      <span className="fm-buy">
                        {[1, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            className="fm-btn"
                            onClick={() => {
                              const r = buySeed(c, n)
                              setToast(r.text)
                              if (r.ok) {
                                setSeed(c)
                                os.sound('click')
                              }
                            }}
                          >
                            买{n}
                          </button>
                        ))}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {panel === 'barn' && (
          <div className="fm-panel fm-barn" role="dialog" aria-label="仓库">
            <header>
              我的仓库 <span className="fm-panel-coins">金币 {social.coins}</span>
              <button type="button" onClick={() => setPanel('none')} aria-label="关闭">×</button>
            </header>
            {barnTotal ? (
              <>
                <div className="fm-grid">
                  {CROP_IDS.filter((c) => social.barn[c]).map((c) => (
                    <div key={c} className="fm-item">
                      <CropIcon crop={c} size={44} />
                      <b>
                        {CROPS[c].name} ×{social.barn[c]}
                      </b>
                      <span>单价 {CROPS[c].price}</span>
                      <button type="button" className="fm-btn" onClick={() => setToast(sell(c).text)}>
                        卖出
                      </button>
                    </div>
                  ))}
                </div>
                <footer>
                  <button
                    type="button"
                    className="fm-btn fm-btn--big"
                    onClick={() => {
                      const r = sellAll()
                      setToast(r.text)
                      if (r.ok) os.sound('tada')
                    }}
                  >
                    全部卖出
                  </button>
                </footer>
              </>
            ) : (
              <p className="fm-empty">仓库空空如也，收获或者去好友家偷点菜吧。</p>
            )}
          </div>
        )}

        {panel === 'log' && (
          <div className="fm-panel fm-log" role="dialog" aria-label="农场日志">
            <header>
              农场日志 <button type="button" onClick={() => setPanel('none')} aria-label="关闭">×</button>
            </header>
            {social.log.length ? (
              <ul>
                {social.log.map((l, i) => (
                  <li key={i}>
                    <time>{new Date(l.at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</time> {l.text}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="fm-empty">还没有动静。成熟的菜放久了，好友会来偷的哦。</p>
            )}
          </div>
        )}
      </div>
      <div className="fm-status">
        <span>{friend ? `${friend.name} 的农场 — 用手摘成熟的菜，或者帮TA除草杀虫` : `${nick} 的农场`}</span>
        <span>
          {CROPS[seed].name}种子 {social.seeds[seed] ?? 0} · 仓库 {barnTotal} · Lv{level}
        </span>
        <button type="button" className="fm-help" onClick={() => void os.msgBox({ title: 'QQ农场', icon: 'info', text: '玩法：\n1. 商店买种子，选“播种”工具点空地种下。\n2. 浇水会长得更快；出现杂草和虫子要及时清理，否则减产。\n3. 成熟后用“手”收获，菜进仓库，在仓库卖钱。\n4. 收获后的枯萎秸秆要用锄头铲掉。\n5. 点右边好友去TA的农场偷菜，小心狗！' })}>
          帮助
        </button>
        <button type="button" className="fm-help" onClick={() => os.wm.close(win.id)}>
          关闭
        </button>
      </div>
    </div>
  )
}
