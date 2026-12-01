import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { QQ_BUDDIES } from '../../lib/qq-bot'
import { useOs, type AppProps } from '../../os/kernel'
import { qqStore } from '../qq/store'
import { CARS, collect, park, PARK_RATE_PER_MIN, socialStore, SPOTS, ticket, TICKET_COOLDOWN_MS, TICKET_REWARD } from './social'
import './farm.css'

const FRIENDS = QQ_BUDDIES.filter((b) => b.group === 'friends').slice(0, 6)
type CarName = (typeof CARS)[number]
const CAR_STYLE: Record<CarName, { color: string; dark: string; kind: 'sport' | 'sedan' | 'beetle' | 'cabrio'; price: string }> = {
  红色小跑车: { color: '#e8302a', dark: '#901010', kind: 'sport', price: '¥ 32万' },
  银色轿车: { color: '#c8ccd4', dark: '#70747c', kind: 'sedan', price: '¥ 18万' },
  黄色甲壳虫: { color: '#f4c81a', dark: '#a07a00', kind: 'beetle', price: '¥ 21万' },
  蓝色敞篷: { color: '#2a6ad8', dark: '#0a3a8a', kind: 'cabrio', price: '¥ 45万' },
}
/** Cars friends leave in my lot (so there is something to 贴条). */
const VISITOR_CARS: ReadonlyArray<{ owner: string; car: CarName }> = [
  { owner: '冷酷王子', car: '红色小跑车' },
  { owner: '星空女神', car: '黄色甲壳虫' },
  { owner: '上善若水', car: '银色轿车' },
]

/** Side-view car, original drawing. */
export function CarArt({ car, width = 120 }: { car: CarName; width?: number }) {
  const { color, dark, kind } = CAR_STYLE[car]
  const id = `car-${kind}`
  const body =
    kind === 'sport'
      ? 'M6 40q0 -8 10 -10l22 -4l16 -10h30l16 10l18 2q8 2 8 10v4h-120z'
      : kind === 'beetle'
        ? 'M8 42q-2 -12 14 -14q8 -18 34 -20q30 0 40 20q16 2 16 14v2h-104z'
        : kind === 'cabrio'
          ? 'M6 40q0 -8 10 -10l30 -4h56l14 4q8 2 8 10v4h-118z'
          : 'M6 40q0 -10 12 -12l18 -2l14 -14h40l14 14l14 2q8 2 8 12v4h-120z'
  return (
    <svg width={width} height={(width * 56) / 130} viewBox="0 0 130 56" aria-label={car}>
      <defs>
        <linearGradient id={`${id}-${color.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="0.25" stopColor={color} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      <ellipse cx="64" cy="50" rx="58" ry="4" fill="rgba(0,0,0,.3)" />
      <path d={body} fill={`url(#${id}-${color.slice(1)})`} stroke="#222" strokeWidth="1.2" strokeLinejoin="round" />
      {kind === 'sport' && <path d="M42 26l14 -8h26l12 8z" fill="#a8d8f8" stroke="#222" />}
      {kind === 'sedan' && (
        <>
          <path d="M38 26l14 -12h16v12z" fill="#a8d8f8" stroke="#222" />
          <path d="M72 14h16l12 12h-28z" fill="#a8d8f8" stroke="#222" />
        </>
      )}
      {kind === 'beetle' && <path d="M28 28q10 -16 26 -16v16zM60 12q20 0 30 16h-30z" fill="#a8d8f8" stroke="#222" />}
      {kind === 'cabrio' && (
        <>
          <path d="M50 26l8 -10" stroke="#222" strokeWidth="2" />
          <circle cx="70" cy="22" r="5" fill="#f4c8a0" stroke="#222" />
          <path d="M64 20q6 -8 12 0" fill="#3a2a1a" />
        </>
      )}
      <rect x="112" y="32" width="8" height="4" rx="1" fill="#fff6a0" stroke="#222" strokeWidth="0.6" />
      <rect x="6" y="33" width="5" height="3" fill="#e02020" />
      {[30, 98].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="44" r="9" fill="#1a1a1a" />
          <circle cx={cx} cy="44" r="4.5" fill="#c8c8c8" stroke="#666" />
          <circle cx={cx} cy="44" r="1.4" fill="#666" />
        </g>
      ))}
    </svg>
  )
}

function Street() {
  return (
    <svg className="pk-street" viewBox="0 0 800 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="pk-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6ab8f0" />
          <stop offset="1" stopColor="#d8f0ff" />
        </linearGradient>
      </defs>
      <rect width="800" height="200" fill="url(#pk-sky)" />
      {[
        [20, 70, 90, '#c8b8a0'],
        [120, 40, 70, '#a8b8c8'],
        [200, 90, 110, '#d8c8b0'],
        [320, 30, 80, '#b8c0d0'],
        [410, 80, 100, '#c8b0a0'],
        [520, 50, 70, '#a8c0b8'],
        [600, 20, 120, '#d0c0a8'],
        [730, 60, 70, '#b0b8c8'],
      ].map(([x, y, w, c]) => (
        <g key={x as number}>
          <rect x={x as number} y={y as number} width={w as number} height={200 - (y as number)} fill={c as string} stroke="#8a8a8a" />
          {Array.from({ length: Math.floor((200 - (y as number)) / 22) }, (_, r) =>
            Array.from({ length: Math.floor((w as number) / 22) }, (_, k) => (
              <rect key={`${r}-${k}`} x={(x as number) + 6 + k * 22} y={(y as number) + 8 + r * 22} width="12" height="12" fill={(r + k) % 3 ? '#8ac8f0' : '#f8e8a0'} stroke="#6a7a8a" strokeWidth="0.6" />
            )),
          )}
        </g>
      ))}
      <rect y="186" width="800" height="14" fill="#9a9a9a" />
    </svg>
  )
}

/** 抢车位 (original): park in friends' lots to earn coins; ticket cars in your own lot. */
export default function Parking({ win }: AppProps) {
  const os = useOs()
  const social = useStore(socialStore)
  const nick = useStore(qqStore, (s) => s.nick)
  const [now, setNow] = useState(Date.now())
  const [lot, setLot] = useState(0)
  const [car, setCar] = useState<CarName | null>(null)
  const [msg, setMsg] = useState('选一辆你的车，再点好友家的空车位停进去。')

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const mine = lot === 0
  const owner = mine ? nick : FRIENDS[lot - 1].name
  const myCarsAt = (c: CarName) => social.parked.find((p) => p.car === c)
  const where = (spot: number) => FRIENDS[Math.floor(spot / SPOTS) - 1]?.name ?? '好友'
  const earned = (since: number) => Math.round(Math.min(60, (now - since) / 60_000) * PARK_RATE_PER_MIN)

  return (
    <div className="pk">
      <div className="pk-head">
        <b>抢车位</b>
        <span className="pk-coins">💰 {social.coins}</span>
        <span>停车 {social.parks} 次</span>
        <span className="pk-spacer" />
        <button type="button" className="fm-btn" onClick={() => os.launch('farm')}>去农场</button>
        <button type="button" className="fm-btn" onClick={() => os.launch('qzone')}>回空间</button>
        <button type="button" className="fm-btn" onClick={() => void os.msgBox({ title: '抢车位', icon: 'info', text: `1. 在下方“我的车库”选一辆车。\n2. 点左侧好友，进TA家停车场，点空车位停车。\n3. 停得越久赚得越多（每分钟 ${PARK_RATE_PER_MIN} 金币，最多 60 分钟），点自己的车收钱开走。\n4. 好友停在你家的车可以“贴条”，每张罚单 +${TICKET_REWARD} 金币。` })}>
          帮助
        </button>
        <button type="button" className="fm-btn" onClick={() => os.wm.close(win.id)}>关闭</button>
      </div>
      <div className="pk-body">
        <ul className="pk-friends" aria-label="停车场">
          {[{ id: 'me', name: `${nick}（我家）`, avatar: '/qq/img/avatar/50.png' }, ...FRIENDS].map((f, i) => {
            const free = i === 0 ? 0 : SPOTS - social.parked.filter((p) => Math.floor(p.spot / SPOTS) === i).length - 1
            return (
              <li key={f.id}>
                <button type="button" className={lot === i ? 'is-on' : undefined} onClick={() => setLot(i)}>
                  <img src={f.avatar} width={28} height={28} alt="" />
                  <span>{f.name}</span>
                  {i > 0 && free > 0 && <em>{free}空</em>}
                </button>
              </li>
            )
          })}
        </ul>
        <div className="pk-lot">
          <Street />
          <div className="pk-sign">{owner} 的私家车位</div>
          <div className="pk-spots">
            {Array.from({ length: SPOTS }, (_, slot) => {
              const spot = lot * SPOTS + slot
              if (mine) {
                const v = VISITOR_CARS[slot]
                const away = !v || now - (social.ticketed[slot] ?? 0) < TICKET_COOLDOWN_MS
                return (
                  <div key={slot} className="pk-spot">
                    <span className="pk-num">{slot + 1}</span>
                    {!away && v ? (
                      <>
                        <CarArt car={v.car} />
                        <p>{v.owner} 的{v.car}</p>
                        <button
                          type="button"
                          className="fm-btn"
                          onClick={() => {
                            setMsg(`给 ${v.owner} 贴了一张罚单，+${ticket(slot)} 金币！`)
                            os.sound('tada')
                          }}
                        >
                          贴条
                        </button>
                      </>
                    ) : (
                      <p className="pk-empty">空车位</p>
                    )}
                  </div>
                )
              }
              // Slot 0 of every friend lot holds the owner's own car.
              const parked = social.parked.find((p) => p.spot === spot)
              const own = slot === 0
              return (
                <div key={slot} className={`pk-spot${!parked && !own && car ? ' is-target' : ''}`}>
                  <span className="pk-num">{slot + 1}</span>
                  {own ? (
                    <>
                      <CarArt car={CARS[(lot + 1) % CARS.length]} />
                      <p>主人自己的车</p>
                    </>
                  ) : parked ? (
                    <>
                      <button type="button" className="pk-carbtn" title="收钱开走" onClick={() => setMsg(`把${parked.car}开走，收入 ${collect(spot)} 金币！`)}>
                        <CarArt car={parked.car as CarName} />
                      </button>
                      <p>
                        我的{parked.car} · +{earned(parked.since)}
                      </p>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="pk-empty pk-park"
                      onClick={() => {
                        if (!car) return setMsg('先在下方车库里选一辆车。')
                        const err = park(spot, car)
                        setMsg(err ?? `${car}停进了 ${owner} 家，每分钟 +${PARK_RATE_PER_MIN} 金币`)
                        if (!err) {
                          os.sound('click')
                          setCar(null)
                        }
                      }}
                    >
                      {car ? `停这里` : '空车位'}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
          <p className="pk-msg">{msg}</p>
        </div>
      </div>
      <div className="pk-garage">
        <b>我的车库</b>
        {CARS.map((c) => {
          const at = myCarsAt(c)
          return (
            <button key={c} type="button" className={`pk-mycar${car === c ? ' is-on' : ''}${at ? ' is-out' : ''}`} onClick={() => (at ? setMsg(`${c}停在 ${where(at.spot)} 家，已赚 ${earned(at.since)} 金币`) : setCar(car === c ? null : c))}>
              <CarArt car={c} width={84} />
              <span>{c}</span>
              <em>{at ? `停在${where(at.spot)}家 +${earned(at.since)}` : CAR_STYLE[c].price}</em>
            </button>
          )
        })}
      </div>
    </div>
  )
}
