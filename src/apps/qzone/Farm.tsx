import { useEffect, useState } from 'react'
import { useStore } from 'zustand'
import { useOs, type AppProps } from '../../os/kernel'
import { MenuBar } from '../../os/ui/Menu'
import { growth, harvest, isRipe, plant, socialStore, steal, water, type Plot } from './social'
import './farm.css'

const CROP_LABEL = { wheat: '小麦', carrot: '胡萝卜', tomato: '番茄' } as const

function Crop({ plot, now }: { readonly plot: Plot; readonly now: number }) {
  if (!plot.crop) return <span className="farm-sprout farm-sprout--empty" />
  const g = growth(plot, now)
  const stage = g >= 1 ? 2 : g > 0.45 ? 1 : 0
  return (
    <svg className="farm-crop" viewBox="0 0 32 32" aria-label={CROP_LABEL[plot.crop]}>
      {stage === 0 && <path d="M16 30V20M16 24c-4 0-6-2-6-6 4 0 6 2 6 6M16 26c4 0 6-2 6-6-4 0-6 2-6 6" stroke="#2f8a2f" strokeWidth="2" fill="none" strokeLinecap="round" />}
      {stage === 1 && (
        <>
          <path d="M16 30V14" stroke="#2f8a2f" strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="13" r="4" fill={plot.crop === 'tomato' ? '#e04a2a' : plot.crop === 'carrot' ? '#e8a020' : '#e8d060'} />
          <path d="M16 22c-5 0-7-3-7-7 5 0 7 3 7 7M16 24c5 0 7-3 7-7-5 0-7 3-7 7" fill="#3aa03a" />
        </>
      )}
      {stage === 2 && (
        <>
          <path d="M16 30V12" stroke="#2f8a2f" strokeWidth="2" strokeLinecap="round" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <circle cx={10 + i * 6} cy={10 + (i % 2) * 4} r={plot.crop === 'wheat' ? 2.4 : 3.4} fill={plot.crop === 'tomato' ? '#e04a2a' : plot.crop === 'carrot' ? '#e8a020' : '#e8d060'} stroke="#8a6010" strokeWidth="0.6" />
            </g>
          ))}
          {plot.stolen && <text x="16" y="28" textAnchor="middle" fontSize="7" fill="#fff">被偷了</text>}
        </>
      )}
    </svg>
  )
}

/** Original QQ-农场-style mini game: till, plant, water, harvest, and steal from the neighbour. */
export default function Farm({ win }: AppProps) {
  const os = useOs()
  const social = useStore(socialStore)
  const [now, setNow] = useState(Date.now())
  const [msg, setMsg] = useState('点一块空地种作物，浇一次水熟得更快。')

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const act = (i: number, kind: 'plant' | 'water' | 'harvest' | 'steal') => {
    const plot = social.plots[i]
    if (kind === 'plant') {
      const err = plant(i)
      setMsg(err ?? '种子种下啦，等它长大。')
      if (!err) os.sound('click')
      return
    }
    if (kind === 'water') {
      if (!plot?.crop) return setMsg('先种点东西吧。')
      water(i)
      setMsg('浇水完成，成熟快了！')
      os.sound('click')
      return
    }
    if (kind === 'harvest') {
      const gain = harvest(i)
      setMsg(gain ? `收获 +${gain} 金币！` : '还没熟，再等等。')
      if (gain) os.sound('tada')
      return
    }
    const err = steal(i)
    setMsg(err ?? '偷到了！主人应该不会发现…')
    if (!err) os.sound('tada')
  }

  const ripe = social.plots.filter((p) => isRipe(p, now)).length

  return (
    <div className="farm">
      <MenuBar
        menus={[
          { label: '&游戏', items: [{ label: '返回QQ空间', onSelect: () => os.launch('qzone') }, 'sep', { label: '关闭', onSelect: () => os.wm.close(win.id) }] },
          { label: '&帮助', items: [{ label: '&怎么玩', onSelect: () => void os.msgBox({ title: 'QQ农场', icon: 'info', text: '点空地种下种子（10 金币），浇水让作物更快成熟；成熟后收获，别人成熟的地可以偷一半。\n\n作物 45 秒成熟（浇水后 25 秒）。' }) }] },
        ]}
      />
      <div className="farm-bar">
        <span className="farm-coins">🪙 {social.coins}</span>
        <span>成熟 {ripe} / {social.plots.length}</span>
        <span>收获 {social.harvests} 次</span>
      </div>
      <div className="farm-field">
        {social.plots.map((plot, i) => {
          const g = growth(plot, now)
          return (
            <button
              key={i}
              type="button"
              className={`farm-plot${plot.crop ? ' has-crop' : ''}${isRipe(plot, now) ? ' is-ripe' : ''}`}
              title={plot.crop ? `${CROP_LABEL[plot.crop]} ${Math.round(g * 100)}%` : '空地'}
              onClick={() => act(i, !plot.crop ? 'plant' : isRipe(plot, now) ? 'harvest' : 'water')}
              onContextMenu={(e) => {
                e.preventDefault()
                act(i, 'steal')
              }}
            >
              <Crop plot={plot} now={now} />
              {plot.crop && !isRipe(plot, now) && <i className="farm-growth" style={{ height: `${Math.round(g * 100)}%` }} />}
            </button>
          )
        })}
      </div>
      <div className="farm-actions">
        <button type="button" className="btn" onClick={() => act(social.plots.findIndex((p) => !p.crop), 'plant')}>种下一颗</button>
        <button type="button" className="btn" onClick={() => social.plots.forEach((p, i) => p.crop && !isRipe(p, now) && water(i))}>全部浇水</button>
        <button type="button" className="btn" onClick={() => social.plots.forEach((p, i) => isRipe(p, now) && harvest(i))}>一键收获</button>
        <button type="button" className="btn" onClick={() => os.launch('parking')}>去抢车位</button>
        <span className="farm-msg">{msg}</span>
      </div>
    </div>
  )
}
