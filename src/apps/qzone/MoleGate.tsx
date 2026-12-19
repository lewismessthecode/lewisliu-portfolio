import { useOs, type AppProps } from '../../os/kernel'
import './mole.css'

export default function MoleGate({ win }: AppProps) {
  const os = useOs()
  return <section className="mole-gate" lang="zh-CN">
    <svg viewBox="0 0 600 260" className="mole-land" aria-hidden="true">
      <defs><linearGradient id="mole-dusk" x2="0" y2="1"><stop stopColor="#20476e" /><stop offset="1" stopColor="#edaa78" /></linearGradient></defs>
      <rect width="600" height="260" fill="url(#mole-dusk)"/><circle cx="449" cy="95" r="45" fill="#ffdf9a"/>
      <path d="M0 166 Q96 96 210 156 T418 140 T600 151V260H0Z" fill="#537f6b"/><path d="M0 208 Q150 155 235 203 T600 180V260H0Z" fill="#29534a"/>
      <path d="M238 260l34-82h53l60 82Z" fill="#c79768"/><path d="M253 179v-64l45-34 47 34v64h-21v-52h-52v52Z" fill="#663e32"/><path d="M241 119l57-47 59 47-9 10-50-36-49 36Z" fill="#e0a362"/>
      <rect x="253" y="112" width="90" height="25" rx="3" fill="#ebbd72"/><text x="298" y="130" textAnchor="middle" fontFamily="sans-serif" fontWeight="700" fontSize="14" fill="#543923">摩尔庄园</text>
      <path d="M275 154h47m-47 11h47m-40-19v28m12-28v28m12-28v28m12-28v28" stroke="#6e4637" strokeWidth="5"/>
      <circle cx="255" cy="142" r="3.5" fill="#ffdf95"/><circle cx="341" cy="142" r="3.5" fill="#ffdf95"/>
    </svg>
    <div className="mole-ticket"><span className="mole-kicker">庄园公告 · 001</span><h1>庄园还没开门</h1><p>这里是摩尔庄园的复刻入口。城堡、拉姆和小游戏还没做好，今天先在门外看看。</p><div className="mole-actions"><button type="button" className="btn" onClick={() => os.wm.close(win.id)}>关闭</button></div></div>
  </section>
}
