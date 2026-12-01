/** Original banner art and small line icons for QQ空间 (no Tencent artwork). */

const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

export function StarBanner() {
  const r = rng(1997)
  const stars = Array.from({ length: 140 }, () => ({ x: r() * 1000, y: r() * 220, s: r() * 1.4 + 0.3, o: r() * 0.7 + 0.3 }))
  const glitter = Array.from({ length: 90 }, () => {
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * 62
    return { x: 700 + Math.cos(a) * d, y: 110 + Math.sin(a) * d * 0.95, s: r() * 2 + 0.4 }
  })
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rad = i % 2 ? 30 : 74
    return `${700 + Math.cos(a) * rad},${112 + Math.sin(a) * rad}`
  }).join(' ')
  return (
    <svg className="qz-banner-art" viewBox="0 0 1000 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="qz-night" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#020a2a" />
          <stop offset="0.6" stopColor="#0a2a6a" />
          <stop offset="1" stopColor="#0e3a8a" />
        </linearGradient>
        <radialGradient id="qz-nebula" cx="0.7" cy="0.5" r="0.45">
          <stop offset="0" stopColor="#4a7ae8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#4a7ae8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="qz-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6c0" />
          <stop offset="0.5" stopColor="#f0c040" />
          <stop offset="1" stopColor="#b07a10" />
        </linearGradient>
      </defs>
      <rect width="1000" height="220" fill="url(#qz-night)" />
      <rect width="1000" height="220" fill="url(#qz-nebula)" />
      {stars.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.s} fill="#fff" opacity={s.o} className={i % 9 ? undefined : 'qz-twinkle'} />
      ))}
      <polygon points={pts} fill="url(#qz-gold)" opacity="0.9" stroke="#fff3b0" strokeWidth="1.5" />
      {glitter.map((g, i) => (
        <circle key={i} cx={g.x} cy={g.y} r={g.s} fill={i % 3 ? '#fff6d0' : '#ffd860'} className={i % 5 ? undefined : 'qz-twinkle'} />
      ))}
      <path d="M0 200Q250 170 500 196T1000 186V220H0Z" fill="#0a1a4a" opacity="0.6" />
    </svg>
  )
}

function Blossom({ x, y, s = 1, c = '#ffc0d0' }: { x: number; y: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-7" rx="5" ry="7" fill={c} stroke="#e890a8" strokeWidth="0.6" transform={`rotate(${a})`} />
      ))}
      <circle r="2.6" fill="#ff7aa0" />
    </g>
  )
}

export function SakuraBanner() {
  const r = rng(2008)
  const flowers = Array.from({ length: 70 }, () => ({ x: r() * 1000, y: r() * 220, s: r() * 1.2 + 0.5, c: r() > 0.5 ? '#ffd0dc' : '#ffe6ee' }))
  return (
    <svg className="qz-banner-art" viewBox="0 0 1000 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="qz-pink" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbe4ea" />
          <stop offset="1" stopColor="#f6c8d4" />
        </linearGradient>
      </defs>
      <rect width="1000" height="220" fill="url(#qz-pink)" />
      <path d="M-10 30Q200 60 330 20M120 46q40 30 90 34M-10 180Q160 150 260 200" stroke="#8a5a4a" strokeWidth="5" fill="none" opacity="0.55" />
      <path d="M1010 40Q820 70 700 30M880 60q-40 30 -90 30" stroke="#8a5a4a" strokeWidth="5" fill="none" opacity="0.55" />
      {flowers.map((f, i) => (
        <Blossom key={i} x={f.x} y={f.y} s={f.s} c={f.c} />
      ))}
      <g fontFamily="Georgia, 'Times New Roman', serif" fill="#7a4a5a" opacity="0.85" textAnchor="middle">
        <text x="520" y="62" fontSize="34">you</text>
        <text x="520" y="100" fontSize="34">make my</text>
        <text x="520" y="140" fontSize="40">heart</text>
        <text x="520" y="182" fontSize="40" fontStyle="italic">
          smile
        </text>
      </g>
    </svg>
  )
}

export type QzIcon = 'feed' | 'heart' | 'at' | 'star' | 'calendar' | 'apps' | 'gift' | 'camera' | 'link' | 'face' | 'refresh' | 'like' | 'comment' | 'share' | 'music' | 'eye' | 'crown'

export function Icon({ name, size = 14 }: { name: QzIcon; size?: number }) {
  const p = {
    feed: <path d="M5 4a2 2 0 1 0 0.1 0M2 13q0 -4 3 -4t3 4M10 5h4M10 8h4M10 11h3" />,
    heart: <path d="M8 13.5L2.6 8.4a3 3 0 0 1 4.2 -4.3L8 5.2l1.2 -1.1a3 3 0 0 1 4.2 4.3z" />,
    at: <path d="M10.5 8a2.5 2.5 0 1 1 -0.1 0M10.5 6v3.5q0 1.5 1.5 1.5t1.5 -3a5.5 5.5 0 1 0 -2.5 4.6" />,
    star: <path d="M8 2l1.8 3.8l4.2 0.6l-3 2.9l0.7 4.1l-3.7 -2l-3.7 2l0.7 -4.1l-3 -2.9l4.2 -0.6z" />,
    calendar: <path d="M3 4h10v9h-10zM3 7h10M6 2.5v3M10 2.5v3" />,
    apps: <path d="M3 3h4v4h-4zM9 3h4v4h-4zM3 9h4v4h-4zM9 9h4v4h-4z" />,
    gift: <path d="M2.5 6h11v3h-11zM3.5 9h9v5h-9zM8 6v8M8 6q-4 -4 -4 -1t4 1q4 -4 4 -1t-4 1" />,
    camera: <path d="M2 5h3l1.2 -1.6h3.6l1.2 1.6h3v8h-12zM8 7a2.3 2.3 0 1 0 0.1 0" />,
    link: <path d="M7 9l2 -2M6 6.5l-1.8 1.8a2.2 2.2 0 0 0 3.1 3.1l1.2 -1.2M10 9.5l1.8 -1.8a2.2 2.2 0 0 0 -3.1 -3.1l-1.2 1.2" />,
    face: <path d="M8 2.5a5.5 5.5 0 1 0 0.1 0M5.8 6.5v0.5M10.2 6.5v0.5M5.5 9.5q2.5 2.5 5 0" />,
    refresh: <path d="M13 8a5 5 0 1 1 -1.5 -3.6M12 2v3h-3" />,
    like: <path d="M5 7l2.5 -4.5q1.5 0 1.5 1.5v2h3.5q1 0 0.8 1.2l-1 4.3q-0.3 1 -1.3 1h-6zM2.5 7h2.5v7.5h-2.5z" />,
    comment: <path d="M2.5 3.5h11v7.5h-6l-3 2.5v-2.5h-2z" />,
    share: <path d="M9 3l4.5 4l-4.5 4v-2.5q-4 0 -6.5 3q0.5 -5.5 6.5 -6.5z" />,
    music: <path d="M6 12V4l7 -1.5v8M6 12a1.6 1.6 0 1 1 -0.1 0M13 10.5a1.6 1.6 0 1 1 -0.1 0" />,
    eye: <path d="M1.5 8q3 -5 6.5 -5t6.5 5q-3 5 -6.5 5t-6.5 -5zM8 6a2 2 0 1 0 0.1 0" />,
    crown: <path d="M2 12l-0.5 -7l3.5 3l3 -5l3 5l3.5 -3l-0.5 7z" />,
  }[name]
  const filled = name === 'crown'
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill={filled ? '#ffc21a' : 'none'} stroke={filled ? '#b07a00' : 'currentColor'} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {p}
    </svg>
  )
}

/** The little gold 黄钻-style badge (original drawing). */
export function VipBadge({ level = 7 }: { level?: number }) {
  return (
    <span className="qz-vip" title={`黄钻 LV${level}`}>
      <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true">
        <path d="M3 1h8l3 3.5l-7 7.5l-7 -7.5z" fill="#ffd23a" stroke="#b07a00" />
        <path d="M0.5 4.5h13M4.5 1l2.5 3.5l2.5 -3.5M7 4.5v7" stroke="#e0a000" strokeWidth="0.8" fill="none" />
      </svg>
      <b>{level}</b>
    </span>
  )
}
