import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import { CARS, PARK_RATE_PER_MIN, collect, park, socialStore } from './social'
import './farm.css'

const OWNERS = ['星空女神', '木兰的少女心', '冷酷王子', '╭倔强ζ女孩╮']

function Car({ color }: { readonly color: string }) {
  return (
    <svg className="park-car" viewBox="0 0 64 32" aria-label="车">
      <path d="M6 22h52l-4-8-10-7H22L10 14 6 22Z" fill={color} stroke="#222" strokeWidth="1.2" />
      <rect x="22" y="9" width="10" height="6" fill="#bfe6ff" stroke="#222" strokeWidth="0.8" />
      <rect x="35" y="9" width="9" height="6" fill="#bfe6ff" stroke="#222" strokeWidth="0.8" />
      <circle cx="18" cy="24" r="5" fill="#222" />
      <circle cx="46" cy="24" r="5" fill="#222" />
      <circle cx="18" cy="24" r="2" fill="#bbb" />
      <circle cx="46" cy="24" r="2" fill="#bbb" />
    </svg>
  )
}

const COLORS: Record<string, string> = { 红色小跑车: '#d02020', 银色轿车: '#b8bcc4', 黄色甲壳虫: '#e8c020', 蓝色敞篷: '#2050b0' }

/** Original 抢车位 mini game: park in a friend's spot, come back later to collect coins. */
export default function Parking({ win }: AppProps) {
  const os = useOs()
  const social = useStore(socialStore)
  const [now, setNow] = useState(Date.now())
  const [msg, setMsg] = useState('把车停到好友的车位，停得越久赚得越多。')

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="park">
      <MenuBar
        menus={[
          { label: '&游戏', items: [{ label: '返回QQ空间', onSelect: () => os.launch('qzone') }, 'sep', { label: '关闭', onSelect: () => os.wm.close(win.id) }] },
          { label: '&帮助', items: [{ label: '&怎么玩', onSelect: () => void os.msgBox({ title: '抢车位', icon: 'info', text: '选一辆车停进好友的空车位，每分钟赚 12 金币（最多算 60 分钟）。点自己的车就能收钱把车位腾出来。' }) }] },
        ]}
      />
      <div className="park-bar">
        <span className="farm-coins">🪙 {social.coins}</span>
        <span>停过 {social.parks} 次车</span>
        <span>每分钟 +{PARK_RATE_PER_MIN} 金币</span>
      </div>
      <div className="park-lots">
        {OWNERS.map((owner, spot) => {
          const car = social.parked.find((p) => p.spot === spot)
          const minutes = car ? Math.min(60, (now - car.since) / 60_000) : 0
          return (
            <div key={spot} className={`park-lot${car ? ' has-car' : ''}`}>
              <p className="park-owner">{owner} 的车位</p>
              <div className="park-slot">
                {car ? (
                  <button type="button" className="park-car-btn" onClick={() => setMsg(`收到 ${collect(spot)} 金币！`)} title="点一下收钱并开走">
                    <Car color={COLORS[car.car] ?? '#c02020'} />
                  </button>
                ) : (
                  <span className="park-empty">空车位</span>
                )}
              </div>
              {car ? (
                <p className="park-info">
                  {car.car} · {Math.floor(minutes)} 分钟 · 可收 {Math.round(minutes * PARK_RATE_PER_MIN)} 金币
                </p>
              ) : (
                <select
                  aria-label={`停在${owner}的车位`}
                  defaultValue=""
                  onChange={(e) => {
                    if (!e.target.value) return
                    const err = park(spot, e.target.value)
                    setMsg(err ?? `停好了，${PARK_RATE_PER_MIN} 金币/分钟。`)
                    if (!err) os.sound('click')
                    e.target.value = ''
                  }}
                >
                  <option value="">停车…</option>
                  {CARS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              )}
            </div>
          )
        })}
      </div>
      <p className="farm-msg">{msg}</p>
    </div>
  )
}
