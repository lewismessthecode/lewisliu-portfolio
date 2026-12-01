/**
 * Original vector art for the QQ农场-style farm: one 800×500 scene with
 * hills, paddies, a cabin, a dog house and an isometric field of 3×6 plots.
 * Everything here is drawn from scratch (no Flash-era assets).
 */
import type { ReactNode } from 'react'
import type { CropId } from './social'

export const VIEW_W = 800
export const VIEW_H = 500
/** Isometric tile half-width / half-height. */
export const TA = 52
export const TB = 26
const OX = 316
const OY = 240
export const ROWS = 3
export const COLS = 6

/** Centre of plot `i` (row-major, 3 rows × 6 cols). */
export function tileCenter(i: number): { x: number; y: number } {
  const r = Math.floor(i / COLS)
  const c = i % COLS
  return { x: OX + (c - r) * TA, y: OY + (c + r) * TB }
}
/** Painter's order: back tiles first. */
export const DRAW_ORDER = Array.from({ length: ROWS * COLS }, (_, i) => i).sort((a, b) => {
  const ra = Math.floor(a / COLS) + (a % COLS)
  const rb = Math.floor(b / COLS) + (b % COLS)
  return ra - rb || (a % COLS) - (b % COLS)
})

export const diamond = (x: number, y: number, a = TA, b = TB) => `M${x} ${y - b}L${x + a} ${y}L${x} ${y + b}L${x - a} ${y}Z`

export function SceneDefs() {
  return (
    <defs>
      <linearGradient id="fm-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#4fb4f0" />
        <stop offset="0.6" stopColor="#a8dcfa" />
        <stop offset="1" stopColor="#e4f6ff" />
      </linearGradient>
      <radialGradient id="fm-sun" cx="0.4" cy="0.35" r="0.7">
        <stop offset="0" stopColor="#fffbe0" />
        <stop offset="0.45" stopColor="#ffe24a" />
        <stop offset="1" stopColor="#ffa514" />
      </radialGradient>
      <linearGradient id="fm-far" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8cc7a4" />
        <stop offset="1" stopColor="#5f9f78" />
      </linearGradient>
      <linearGradient id="fm-hill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8fd44e" />
        <stop offset="1" stopColor="#5fae2e" />
      </linearGradient>
      <linearGradient id="fm-grass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9ad957" />
        <stop offset="0.5" stopColor="#7cc73d" />
        <stop offset="1" stopColor="#5aa62a" />
      </linearGradient>
      <radialGradient id="fm-yard" cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stopColor="#fbf3d2" />
        <stop offset="0.8" stopColor="#eadca4" />
        <stop offset="1" stopColor="#d9c88a" />
      </radialGradient>
      <linearGradient id="fm-soil" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#8a5530" />
        <stop offset="1" stopColor="#5e3518" />
      </linearGradient>
      <linearGradient id="fm-soil-dry" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#c89a62" />
        <stop offset="1" stopColor="#9c7040" />
      </linearGradient>
      <linearGradient id="fm-soil-wet" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#6a3c1c" />
        <stop offset="1" stopColor="#3e220e" />
      </linearGradient>
      <linearGradient id="fm-bed" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7a4a26" />
        <stop offset="1" stopColor="#4a2a12" />
      </linearGradient>
      <linearGradient id="fm-wall" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#d9a866" />
        <stop offset="1" stopColor="#b9864a" />
      </linearGradient>
      <linearGradient id="fm-wall-side" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#a87640" />
        <stop offset="1" stopColor="#8a5c2c" />
      </linearGradient>
      <linearGradient id="fm-roof" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6b5a4c" />
        <stop offset="1" stopColor="#4a3c30" />
      </linearGradient>
      <linearGradient id="fm-leaf" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8ee05a" />
        <stop offset="1" stopColor="#2f9a2a" />
      </linearGradient>
      <linearGradient id="fm-leaf-dark" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5cc040" />
        <stop offset="1" stopColor="#1f7420" />
      </linearGradient>
      <radialGradient id="fm-tomato" cx="0.35" cy="0.3" r="0.75">
        <stop offset="0" stopColor="#ffb0a0" />
        <stop offset="0.35" stopColor="#f2402a" />
        <stop offset="1" stopColor="#a81808" />
      </radialGradient>
      <radialGradient id="fm-pumpkin" cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ffd890" />
        <stop offset="0.4" stopColor="#ff9a1e" />
        <stop offset="1" stopColor="#c05a00" />
      </radialGradient>
      <linearGradient id="fm-eggplant" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#b070e0" />
        <stop offset="0.45" stopColor="#6a2aa0" />
        <stop offset="1" stopColor="#3a1060" />
      </linearGradient>
      <radialGradient id="fm-straw" cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#ff9a9a" />
        <stop offset="0.4" stopColor="#ee2a3a" />
        <stop offset="1" stopColor="#a00a1a" />
      </radialGradient>
      <linearGradient id="fm-corn" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#fff07a" />
        <stop offset="1" stopColor="#e8b010" />
      </linearGradient>
      <linearGradient id="fm-wheat" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff0a0" />
        <stop offset="1" stopColor="#d8a020" />
      </linearGradient>
      <linearGradient id="fm-carrot" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffb040" />
        <stop offset="1" stopColor="#e86a00" />
      </linearGradient>
      <radialGradient id="fm-rose" cx="0.4" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#ff8aa0" />
        <stop offset="0.5" stopColor="#e0103a" />
        <stop offset="1" stopColor="#900020" />
      </radialGradient>
      <linearGradient id="fm-wood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#e2b072" />
        <stop offset="1" stopColor="#b07a3a" />
      </linearGradient>
    </defs>
  )
}

const Cloud = ({ x, y, s = 1, className }: { x: number; y: number; s?: number; className?: string }) => (
  <g className={className} transform={`translate(${x} ${y}) scale(${s})`} opacity="0.95">
    <ellipse cx="0" cy="8" rx="38" ry="12" fill="#fff" />
    <ellipse cx="-16" cy="2" rx="16" ry="12" fill="#fff" />
    <ellipse cx="8" cy="-4" rx="20" ry="16" fill="#fff" />
    <ellipse cx="26" cy="4" rx="14" ry="10" fill="#fff" />
    <ellipse cx="2" cy="12" rx="34" ry="6" fill="#dceefa" />
  </g>
)

function Picket({ x, y, h = 30 }: { x: number; y: number; h?: number }) {
  return <path d={`M${x} ${y}v${-h}l4 -6l4 6v${h}z`} fill="url(#fm-wood)" stroke="#6b4420" strokeWidth="1" />
}

function Fence({ points }: { points: Array<[number, number]> }) {
  return (
    <g>
      {points.slice(1).map(([x, y], i) => {
        const [px, py] = points[i]
        return (
          <g key={i}>
            <line x1={px + 4} y1={py - 22} x2={x + 4} y2={y - 22} stroke="#8a5a2a" strokeWidth="4" strokeLinecap="round" />
            <line x1={px + 4} y1={py - 10} x2={x + 4} y2={y - 10} stroke="#8a5a2a" strokeWidth="4" strokeLinecap="round" />
          </g>
        )
      })}
      {points.map(([x, y], i) => (
        <Picket key={i} x={x} y={y} />
      ))}
    </g>
  )
}

const fencePts = (x0: number, y0: number, x1: number, y1: number, n: number): Array<[number, number]> =>
  Array.from({ length: n }, (_, i) => [x0 + ((x1 - x0) * i) / (n - 1), y0 + ((y1 - y0) * i) / (n - 1)])

function Cabin() {
  return (
    <g transform="translate(560 64)">
      <ellipse cx="80" cy="152" rx="96" ry="14" fill="rgba(60,40,10,.18)" />
      {/* side wall */}
      <path d="M118 70l44 -22v84l-44 20z" fill="url(#fm-wall-side)" stroke="#5a3a18" />
      {/* front wall planks */}
      <rect x="18" y="70" width="100" height="82" fill="url(#fm-wall)" stroke="#5a3a18" />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1={18 + i * 11} y1="70" x2={18 + i * 11} y2="152" stroke="#a87444" strokeWidth="1" />
      ))}
      {/* gable */}
      <path d="M12 72l56 -52l56 52z" fill="url(#fm-wall)" stroke="#5a3a18" />
      {/* roof */}
      <path d="M2 76l66 -62l100 -10l-58 60z" fill="url(#fm-roof)" stroke="#2e241c" />
      <path d="M68 14l100 -10l4 4l-102 12z" fill="#7a6858" />
      {Array.from({ length: 6 }, (_, i) => (
        <line key={i} x1={14 + i * 10} y1={66 - i * 9} x2={112 + i * 10} y2={56 - i * 9} stroke="#3a2e24" strokeWidth="1" opacity="0.6" />
      ))}
      {/* door */}
      <path d="M52 152v-46q16 -10 32 0v46z" fill="#7a4a1c" stroke="#3a2008" />
      <line x1="68" y1="100" x2="68" y2="152" stroke="#3a2008" />
      <circle cx="78" cy="128" r="2" fill="#f0d070" />
      {/* window on the side */}
      <path d="M130 86l20 -10v24l-20 10z" fill="#bfe6ff" stroke="#3a2008" strokeWidth="2" />
      <path d="M140 81v24M130 98l20 -10" stroke="#3a2008" strokeWidth="1.5" />
      {/* chimney */}
      <rect x="128" y="-6" width="12" height="22" fill="#9a8a7a" stroke="#3a2e24" />
    </g>
  )
}

function DogHouse({ dog }: { dog: boolean }) {
  return (
    <g transform="translate(452 128)">
      <ellipse cx="32" cy="62" rx="44" ry="8" fill="rgba(60,40,10,.18)" />
      <path d="M4 30l28 -24l28 24v32h-56z" fill="#f4f0e6" stroke="#6a5a4a" />
      <path d="M0 32l32 -30l32 30l-4 3l-28 -26l-28 26z" fill="#c0503a" stroke="#6a2010" />
      <path d="M20 62v-16q12 -12 24 0v16z" fill="#2a1a10" />
      <text x="32" y="28" textAnchor="middle" fontSize="7" fill="#6a5a4a" fontWeight="700">
        DOG
      </text>
      {dog && (
        <g className="fm-dog" transform="translate(66 32)">
          <ellipse cx="14" cy="24" rx="14" ry="9" fill="#fff" stroke="#6a5a4a" />
          <circle cx="4" cy="10" r="10" fill="#fff" stroke="#6a5a4a" />
          <ellipse cx="-3" cy="6" rx="4" ry="7" fill="#8a5a2a" />
          <ellipse cx="10" cy="4" rx="4" ry="7" fill="#8a5a2a" />
          <circle cx="1" cy="10" r="1.6" fill="#000" />
          <circle cx="7" cy="10" r="1.6" fill="#000" />
          <ellipse cx="4" cy="15" rx="3" ry="2" fill="#000" />
          <path d="M26 20q8 -6 6 -12" stroke="#6a5a4a" strokeWidth="3" fill="none" strokeLinecap="round" className="fm-dog-tail" />
        </g>
      )}
    </g>
  )
}

function Tree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-3" y="-4" width="6" height="16" fill="#7a4a1c" />
      <circle cx="0" cy="-14" r="14" fill="url(#fm-leaf-dark)" />
      <circle cx="-9" cy="-6" r="9" fill="url(#fm-leaf-dark)" />
      <circle cx="9" cy="-6" r="9" fill="url(#fm-leaf-dark)" />
      <circle cx="-4" cy="-18" r="5" fill="#a8e878" opacity="0.6" />
    </g>
  )
}

function Paddies() {
  return (
    <g>
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={`M-10 ${150 + i * 13}Q120 ${132 + i * 15} 250 ${150 + i * 12}L250 ${160 + i * 12}Q120 ${143 + i * 15} -10 ${162 + i * 13}Z`}
          fill={i % 2 ? '#6fbf8a' : '#9ad8e0'}
          stroke="#4f9a5a"
          strokeWidth="1"
        />
      ))}
    </g>
  )
}

function Bush({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="0" rx="16" ry="10" fill="#3f9a2a" />
      <ellipse cx="-8" cy="-4" rx="9" ry="8" fill="#5cbc3a" />
      <ellipse cx="8" cy="-5" rx="9" ry="8" fill="#5cbc3a" />
      <circle cx="-6" cy="-8" r="2" fill="#ffe24a" />
      <circle cx="6" cy="-9" r="2" fill="#ff7aa0" />
    </g>
  )
}

/** Static backdrop (sky, hills, buildings). */
export function Backdrop({ visiting, sign }: { visiting: boolean; sign: [string, string] }) {
  return (
    <g>
      <rect width={VIEW_W} height={VIEW_H} fill="url(#fm-sky)" />
      <g className="fm-sun" transform="translate(410 58)">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M0 -38l4 10h-8z" fill="#ffd84a" opacity="0.8" transform={`rotate(${i * 30})`} />
        ))}
        <circle r="24" fill="url(#fm-sun)" />
      </g>
      <Cloud x={180} y={46} s={1.1} className="fm-cloud fm-cloud--a" />
      <Cloud x={560} y={36} s={0.8} className="fm-cloud fm-cloud--b" />
      <Cloud x={720} y={78} s={0.6} className="fm-cloud fm-cloud--a" />
      <path d="M0 150Q60 100 130 128T260 118T400 130T540 110T680 126T800 112V200H0Z" fill="url(#fm-far)" />
      <Paddies />
      <path d="M0 200Q120 168 260 178T520 170T800 166V260H0Z" fill="url(#fm-hill)" />
      <rect y="210" width={VIEW_W} height={VIEW_H - 210} fill="url(#fm-grass)" />
      <ellipse cx="610" cy="205" rx="200" ry="50" fill="url(#fm-yard)" />
      <Tree x={268} y={186} s={0.9} />
      <Tree x={296} y={176} s={0.7} />
      <Tree x={768} y={232} s={1.1} />
      <Fence points={fencePts(420, 168, 560, 150, 8)} />
      <Fence points={fencePts(728, 160, 790, 200, 4)} />
      <Cabin />
      <DogHouse dog={visiting} />
      <Fence points={fencePts(600, 268, 790, 238, 9)} />
      <Bush x={720} y={300} />
      <Bush x={70} y={470} />
      <Bush x={680} y={460} />
      {/* wooden sign */}
      <g transform="translate(18 226)">
        <rect x="26" y="40" width="6" height="40" fill="#7a4a1c" />
        <rect x="58" y="40" width="6" height="40" fill="#7a4a1c" />
        <rect x="0" y="0" width="92" height="50" rx="6" fill="url(#fm-wood)" stroke="#6b4420" strokeWidth="2" />
        <text x="46" y="21" textAnchor="middle" fontSize="13" fontWeight="700" fill="#4a2a0a">
          {sign[0]}
        </text>
        <text x="46" y="39" textAnchor="middle" fontSize="13" fontWeight="700" fill="#4a2a0a">
          {sign[1]}
        </text>
      </g>
    </g>
  )
}

/** The raised soil bed under the whole field. */
export function FieldBed() {
  const top = tileCenter(0)
  const right = tileCenter(COLS - 1)
  const bottom = tileCenter(ROWS * COLS - 1)
  const left = tileCenter((ROWS - 1) * COLS)
  const m = 12
  const d = `M${top.x} ${top.y - TB - m}L${right.x + TA + m * 2} ${right.y}L${bottom.x} ${bottom.y + TB + m}L${left.x - TA - m * 2} ${left.y}Z`
  return (
    <g>
      <path d={d} transform="translate(0 12)" fill="#3a200c" />
      <path d={d} fill="url(#fm-bed)" stroke="#e6c690" strokeWidth="3" />
    </g>
  )
}

export function Soil({ x, y, state, hot }: { x: number; y: number; state: 'normal' | 'dry' | 'wet'; hot: boolean }) {
  const fill = state === 'dry' ? 'url(#fm-soil-dry)' : state === 'wet' ? 'url(#fm-soil-wet)' : 'url(#fm-soil)'
  return (
    <g>
      <path d={`M${x - TA + 3} ${y}L${x} ${y + TB - 2}L${x} ${y + TB + 5}L${x - TA + 3} ${y + 7}Z`} fill="#4a2a12" />
      <path d={`M${x} ${y + TB - 2}L${x + TA - 3} ${y}L${x + TA - 3} ${y + 7}L${x} ${y + TB + 5}Z`} fill="#331a08" />
      <path d={diamond(x, y, TA - 3, TB - 2)} fill={fill} stroke={hot ? '#ffe84a' : '#3a200c'} strokeWidth={hot ? 3 : 1} />
      {[-0.5, 0, 0.5].map((t) => (
        <path key={t} d={`M${x - (TA - 10) / 2 + t * (TA - 10)} ${y - (TB - 6) / 2 + t * 0}l${(TA - 10) / 2} ${(TB - 6) / 2}`} stroke="rgba(0,0,0,.18)" strokeWidth="2" strokeLinecap="round" transform={`translate(${t * 14} ${t * 7})`} />
      ))}
      {state === 'dry' && <path d={`M${x - 16} ${y - 2}l8 3l4 -4l7 5M${x + 4} ${y + 6}l6 -3l6 4`} stroke="#6a4a24" strokeWidth="1.2" fill="none" />}
    </g>
  )
}

/* ---------- crops ---------- */

const Leaf = ({ d, dark }: { d: string; dark?: boolean }) => <path d={d} fill={dark ? 'url(#fm-leaf-dark)' : 'url(#fm-leaf)'} stroke="#1f6a1a" strokeWidth="0.8" />

function Sprout() {
  return (
    <g>
      <path d="M0 0v-10" stroke="#3a9a2a" strokeWidth="2" strokeLinecap="round" />
      <Leaf d="M0 -9q-10 -2 -11 -10q9 0 11 10z" />
      <Leaf d="M0 -9q10 -2 11 -10q-9 0 -11 10z" />
    </g>
  )
}

function Seedling({ dark }: { dark?: boolean }) {
  return (
    <g>
      <Leaf dark={dark} d="M0 0q-18 -4 -20 -18q14 0 20 18z" />
      <Leaf dark={dark} d="M0 0q18 -4 20 -18q-14 0 -20 18z" />
      <Leaf dark={dark} d="M0 0q-6 -16 0 -26q6 10 0 26z" />
    </g>
  )
}

function Sparkle({ x, y }: { x: number; y: number }) {
  return <path className="fm-sparkle" d={`M${x} ${y - 6}l1.6 4.4l4.4 1.6l-4.4 1.6l-1.6 4.4l-1.6 -4.4l-4.4 -1.6l4.4 -1.6z`} fill="#fffbd0" />
}

function Ripe({ crop }: { crop: CropId }): ReactNode {
  switch (crop) {
    case 'wheat':
      return (
        <g>
          {[-14, -7, 0, 7, 14].map((dx, i) => (
            <g key={dx} transform={`translate(${dx} 0) rotate(${dx * 0.8})`}>
              <path d={`M0 0v-${30 + (i % 2) * 6}`} stroke="#b88a1a" strokeWidth="1.6" />
              {[0, 1, 2, 3, 4].map((k) => (
                <ellipse key={k} cx={k % 2 ? 2.5 : -2.5} cy={-(30 + (i % 2) * 6) + k * 4} rx="2.6" ry="4" fill="url(#fm-wheat)" stroke="#a87810" strokeWidth="0.5" />
              ))}
            </g>
          ))}
        </g>
      )
    case 'carrot':
      return (
        <g>
          {[-12, 0, 12].map((dx) => (
            <g key={dx} transform={`translate(${dx} 0)`}>
              <path d="M-5 -2q5 12 10 0z" fill="url(#fm-carrot)" stroke="#b04a00" strokeWidth="0.8" />
              <ellipse cx="0" cy="-2" rx="5.5" ry="3" fill="url(#fm-carrot)" stroke="#b04a00" strokeWidth="0.8" />
              <path d="M0 -3q-8 -10 -6 -22M0 -3q0 -12 2 -24M0 -3q8 -8 8 -20" stroke="#3aa02a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </g>
          ))}
        </g>
      )
    case 'tomato':
      return (
        <g>
          <Seedling />
          <path d="M0 0v-34" stroke="#2f8a2f" strokeWidth="2.4" />
          <Leaf d="M0 -20q-16 -2 -18 -14q12 0 18 14z" />
          <Leaf d="M0 -26q16 -2 18 -14q-12 0 -18 14z" />
          {[[-9, -22], [8, -30], [-3, -36], [10, -16]].map(([x, y]) => (
            <g key={`${x}${y}`}>
              <circle cx={x} cy={y} r="6.5" fill="url(#fm-tomato)" stroke="#7a1000" strokeWidth="0.6" />
              <path d={`M${x - 3} ${y - 6}l3 2l3 -2`} stroke="#2a7a1a" strokeWidth="1.4" fill="none" />
            </g>
          ))}
        </g>
      )
    case 'corn':
      return (
        <g>
          <path d="M0 0v-48" stroke="#3a8a2a" strokeWidth="3" />
          <Leaf d="M0 -10q-22 -4 -26 -24q14 6 26 24z" />
          <Leaf d="M0 -18q22 -4 26 -24q-14 6 -26 24z" />
          <Leaf dark d="M0 -32q-16 -6 -14 -22q8 8 14 22z" />
          {[[-7, -30, -20], [7, -24, 20]].map(([x, y, r]) => (
            <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
              <ellipse cx="0" cy="0" rx="5" ry="12" fill="url(#fm-corn)" stroke="#a87810" strokeWidth="0.8" />
              {[-8, -4, 0, 4, 8].map((yy) => (
                <line key={yy} x1="-4" y1={yy} x2="4" y2={yy} stroke="#c89a10" strokeWidth="0.6" />
              ))}
              <path d="M-5 4q-4 -10 0 -14M5 4q4 -10 0 -14" stroke="#5cb040" strokeWidth="2" fill="none" />
            </g>
          ))}
          <path d="M0 -48l-4 -8M0 -48l4 -8M0 -48v-9" stroke="#d8b040" strokeWidth="1.5" />
        </g>
      )
    case 'eggplant':
      return (
        <g>
          <Seedling dark />
          <path d="M0 0v-30" stroke="#4a3a6a" strokeWidth="2" />
          <Leaf dark d="M0 -24q-18 0 -20 -14q14 0 20 14z" />
          <Leaf dark d="M0 -28q18 0 20 -14q-14 0 -20 14z" />
          {[[-10, -14, 15], [9, -16, -12], [0, -22, 0]].map(([x, y, r]) => (
            <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
              <path d="M0 -6q-6 0 -6 10q0 10 6 10q6 0 6 -10q0 -10 -6 -10z" fill="url(#fm-eggplant)" stroke="#2a0a40" strokeWidth="0.6" />
              <path d="M-4 -6l4 -3l4 3l-4 2z" fill="#3a7a2a" />
              <ellipse cx="-2" cy="0" rx="1.4" ry="4" fill="#fff" opacity="0.35" />
            </g>
          ))}
        </g>
      )
    case 'strawberry':
      return (
        <g>
          {[-14, 0, 14].map((dx) => (
            <g key={dx} transform={`translate(${dx} 0)`}>
              <Leaf d="M0 0q-12 -2 -12 -12q10 0 12 12z" />
              <Leaf d="M0 0q12 -2 12 -12q-10 0 -12 12z" />
              <Leaf dark d="M0 0q-4 -12 0 -18q4 6 0 18z" />
            </g>
          ))}
          {[[-10, -4], [6, -6], [16, -2], [-2, -12]].map(([x, y]) => (
            <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
              <path d="M0 8q-7 -4 -6 -10q3 -3 6 -1q3 -2 6 1q1 6 -6 10z" fill="url(#fm-straw)" stroke="#7a0010" strokeWidth="0.6" />
              <path d="M-4 -3l4 2l4 -2l-4 -2z" fill="#2a8a1a" />
              {[[-2, 0], [2, 1], [0, 4], [-3, 3], [3, 4]].map(([a, b]) => (
                <circle key={`${a}${b}`} cx={a} cy={b} r="0.6" fill="#ffe680" />
              ))}
            </g>
          ))}
        </g>
      )
    case 'pumpkin':
      return (
        <g>
          <Leaf dark d="M-6 -4q-20 0 -20 -14q14 -2 20 14z" />
          <Leaf d="M6 -6q20 0 20 -14q-14 -2 -20 14z" />
          <path d="M-20 -2q10 -10 20 -6t22 -2" stroke="#3a8a2a" strokeWidth="2" fill="none" />
          <g transform="translate(0 -12)">
            <ellipse cx="-8" cy="0" rx="9" ry="12" fill="url(#fm-pumpkin)" stroke="#8a3a00" strokeWidth="0.8" />
            <ellipse cx="8" cy="0" rx="9" ry="12" fill="url(#fm-pumpkin)" stroke="#8a3a00" strokeWidth="0.8" />
            <ellipse cx="0" cy="0" rx="9" ry="13" fill="url(#fm-pumpkin)" stroke="#8a3a00" strokeWidth="0.8" />
            <path d="M0 -13q2 -6 6 -8" stroke="#5a4a1a" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        </g>
      )
    case 'rose':
      return (
        <g>
          {[-12, 0, 12].map((dx, i) => (
            <g key={dx} transform={`translate(${dx} 0)`}>
              <path d={`M0 0v-${26 + i * 4}`} stroke="#2f7a2a" strokeWidth="1.8" />
              <Leaf d="M0 -10q-10 -2 -10 -10q8 0 10 10z" />
              <Leaf dark d="M0 -16q10 -2 10 -10q-8 0 -10 10z" />
              <g transform={`translate(0 ${-30 - i * 4})`}>
                <circle r="7" fill="url(#fm-rose)" stroke="#6a0010" strokeWidth="0.6" />
                <path d="M-3 -1q3 -4 6 0q-1 4 -4 3q-3 -1 0 -3" stroke="#6a0010" strokeWidth="0.9" fill="none" />
                <path d="M-6 3q6 5 12 0" stroke="#6a0010" strokeWidth="0.8" fill="none" />
              </g>
            </g>
          ))}
        </g>
      )
  }
}

function Flowering({ crop }: { crop: CropId }) {
  const bloom = crop === 'eggplant' ? '#c890ff' : crop === 'rose' ? '#ff8aa0' : crop === 'strawberry' ? '#ffffff' : '#ffe24a'
  const tall = crop === 'corn' || crop === 'wheat'
  return (
    <g>
      <Seedling dark={crop === 'eggplant'} />
      <path d={`M0 0v-${tall ? 36 : 26}`} stroke="#2f8a2f" strokeWidth="2" />
      <Leaf d={`M0 -${tall ? 18 : 14}q-16 -2 -16 -14q12 0 16 14z`} />
      <Leaf d={`M0 -${tall ? 24 : 18}q16 -2 16 -14q-12 0 -16 14z`} />
      {crop === 'wheat' ? (
        <path d="M0 -36l-3 -8M0 -36l3 -8M-8 -28l-2 -8M8 -28l2 -8" stroke="#a8c040" strokeWidth="3" strokeLinecap="round" />
      ) : (
        [[-8, -22], [7, -28], [0, tall ? -38 : -28]].map(([x, y]) => (
          <g key={`${x}${y}`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} cx={x + 3 * Math.cos((a * Math.PI) / 180)} cy={y + 3 * Math.sin((a * Math.PI) / 180)} r="2.4" fill={bloom} stroke="rgba(0,0,0,.2)" strokeWidth="0.4" />
            ))}
            <circle cx={x} cy={y} r="1.6" fill="#f0a000" />
          </g>
        ))
      )}
    </g>
  )
}

function Withered() {
  return (
    <g>
      <path d="M-8 0q-2 -10 -10 -14M0 0q2 -14 -4 -22M8 0q4 -8 12 -10" stroke="#8a6a3a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M-14 -12q-6 2 -8 -2M-3 -18q4 -2 6 2" stroke="#a88a5a" strokeWidth="2" fill="none" />
    </g>
  )
}

export function Crop({ crop, stage, withered, x, y }: { crop: CropId; stage: 0 | 1 | 2 | 3 | 4; withered?: boolean; x: number; y: number }) {
  let body: ReactNode
  if (withered) body = <Withered />
  else if (stage === 0)
    body = (
      <g>
        <ellipse cx="0" cy="-1" rx="10" ry="4" fill="#4a2a10" />
        {[-5, 0, 5].map((dx) => (
          <ellipse key={dx} cx={dx} cy={-2 + Math.abs(dx) / 5} rx="1.6" ry="1.1" fill="#e8d8a0" />
        ))}
      </g>
    )
  else if (stage === 1) body = <Sprout />
  else if (stage === 2) body = <Seedling dark={crop === 'eggplant'} />
  else if (stage === 3) body = <Flowering crop={crop} />
  else body = <Ripe crop={crop} />
  return (
    <g transform={`translate(${x} ${y + 6}) scale(1.22)`} className={stage === 4 && !withered ? 'fm-crop is-ripe' : 'fm-crop'}>
      <ellipse cx="0" cy="0" rx="18" ry="5" fill="rgba(0,0,0,.18)" />
      {body}
      {stage === 4 && !withered && (
        <>
          <Sparkle x={-16} y={-30} />
          <Sparkle x={18} y={-20} />
        </>
      )}
    </g>
  )
}

export function Weeds({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: n }, (_, i) => (
        <g key={i} transform={`translate(${i ? 22 : -24} ${i ? 2 : -2})`}>
          <path d="M0 4q-6 -8 -4 -16M0 4q0 -10 3 -18M0 4q5 -6 8 -12M0 4q-8 -4 -10 -8" stroke="#2f7a1a" strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle cx="3" cy="-14" r="1.6" fill="#f4f4a0" />
        </g>
      ))}
    </g>
  )
}

export function Bugs({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: n }, (_, i) => (
        <g key={i} className="fm-bug" transform={`translate(${-4 + i * 10} -18)`}>
          <ellipse cx="0" cy="0" rx="5" ry="4" fill="#d0201a" stroke="#000" strokeWidth="0.8" />
          <line x1="0" y1="-4" x2="0" y2="4" stroke="#000" strokeWidth="0.8" />
          <circle cx="-2" cy="-1" r="0.9" fill="#000" />
          <circle cx="2" cy="1.5" r="0.9" fill="#000" />
          <circle cx="0" cy="-5" r="2" fill="#000" />
        </g>
      ))}
    </g>
  )
}

/* ---------- toolbar & HUD icons (32×32 viewBox) ---------- */

export type ToolId = 'hand' | 'hoe' | 'seed' | 'water' | 'weed' | 'bug'

export function ToolIcon({ tool, size = 30 }: { tool: ToolId | 'shop' | 'barn' | 'friends' | 'log' | 'home' | 'coin'; size?: number }) {
  const g = (() => {
    switch (tool) {
      case 'hand':
        return (
          <g>
            <path d="M10 30q-6 -6 -6 -12l2 -4q2 -1 3 1l1 4v-14q0 -3 3 -3t3 3v8v-10q0 -3 3 -3t3 3v10v-8q0 -3 3 -3t3 3v14q0 8 -6 11z" fill="#ffe0c0" stroke="#8a5a3a" strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M13 20v-6M18 20v-8M23 20v-6" stroke="#c09070" strokeWidth="1" />
          </g>
        )
      case 'hoe':
        return (
          <g>
            <path d="M6 28l18 -20" stroke="#a8743a" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M18 6l10 -2l2 10l-6 -2z" fill="#b8c4cc" stroke="#4a5560" strokeWidth="1.2" strokeLinejoin="round" />
          </g>
        )
      case 'seed':
        return (
          <g>
            <path d="M8 12q-2 16 2 18h12q4 -2 2 -18z" fill="#e8c890" stroke="#8a5a2a" strokeWidth="1.4" />
            <path d="M8 12q8 -6 16 0" fill="#d8b070" stroke="#8a5a2a" strokeWidth="1.4" />
            <path d="M12 8q4 2 8 0" stroke="#8a5a2a" strokeWidth="2" fill="none" />
            <path d="M16 26v-8M16 20q-4 -2 -5 -6q4 0 5 6M16 21q4 -2 5 -6q-4 0 -5 6" stroke="#2f8a2f" strokeWidth="1.4" fill="#5cc040" />
          </g>
        )
      case 'water':
        return (
          <g>
            <path d="M8 14h14v12q0 3 -3 3h-8q-3 0 -3 -3z" fill="#5aaaf0" stroke="#1a4a8a" strokeWidth="1.4" />
            <path d="M22 18l8 -8" stroke="#1a4a8a" strokeWidth="3" strokeLinecap="round" />
            <path d="M10 14q5 -8 10 0" stroke="#1a4a8a" strokeWidth="2" fill="none" />
            <path d="M29 14l1 3M27 17l0 3" stroke="#5ac8ff" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )
      case 'weed':
        return (
          <g>
            <path d="M16 28q-6 -10 -4 -20M16 28q0 -12 4 -22M16 28q6 -8 10 -14" stroke="#2f8a1a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path d="M6 26l20 -20" stroke="#e02020" strokeWidth="3" strokeLinecap="round" />
            <circle cx="16" cy="16" r="12" stroke="#e02020" strokeWidth="2.4" fill="none" />
          </g>
        )
      case 'bug':
        return (
          <g>
            <rect x="9" y="12" width="12" height="17" rx="3" fill="#7ad04a" stroke="#2a6a1a" strokeWidth="1.4" />
            <rect x="12" y="6" width="6" height="6" fill="#e0e0e0" stroke="#555" strokeWidth="1.2" />
            <path d="M18 8h6l2 -2" stroke="#555" strokeWidth="1.6" fill="none" />
            <path d="M27 4l2 -1M28 7h2M27 10l2 1" stroke="#9ad8ff" strokeWidth="1.4" />
            <ellipse cx="15" cy="21" rx="3" ry="2.4" fill="#d0201a" />
          </g>
        )
      case 'shop':
        return (
          <g>
            <rect x="5" y="14" width="22" height="15" fill="#f4e4c0" stroke="#8a5a2a" strokeWidth="1.2" />
            <path d="M3 14l3 -8h20l3 8z" fill="#e03a2a" stroke="#8a1a0a" strokeWidth="1.2" />
            <path d="M9 6l-2 8M14 6l-1 8M19 6l1 8M24 6l2 8" stroke="#fff" strokeWidth="2" />
            <rect x="9" y="19" width="6" height="10" fill="#8a5a2a" />
            <rect x="18" y="18" width="6" height="5" fill="#bfe6ff" stroke="#8a5a2a" />
          </g>
        )
      case 'barn':
        return (
          <g>
            <path d="M4 14l12 -9l12 9v15h-24z" fill="#c8402a" stroke="#6a1a0a" strokeWidth="1.2" />
            <path d="M2 15l14 -11l14 11" stroke="#fff" strokeWidth="2" fill="none" />
            <rect x="11" y="17" width="10" height="12" fill="#f4e4c0" stroke="#6a1a0a" />
            <path d="M11 17l10 12M21 17l-10 12" stroke="#6a1a0a" />
          </g>
        )
      case 'friends':
        return (
          <g>
            <circle cx="11" cy="11" r="5" fill="#ffd8a8" stroke="#8a5a3a" />
            <path d="M3 27q0 -10 8 -10t8 10z" fill="#4a8ae8" stroke="#1a4a8a" />
            <circle cx="22" cy="12" r="5" fill="#ffd8a8" stroke="#8a5a3a" />
            <path d="M14 28q0 -10 8 -10t8 10z" fill="#ff7aa0" stroke="#a02a4a" />
          </g>
        )
      case 'log':
        return (
          <g>
            <rect x="7" y="4" width="18" height="24" rx="2" fill="#fffbe8" stroke="#8a5a2a" strokeWidth="1.2" />
            <path d="M11 10h10M11 15h10M11 20h7" stroke="#8a5a2a" strokeWidth="1.4" />
          </g>
        )
      case 'home':
        return (
          <g>
            <path d="M16 3l3.6 7.4l8.1 1.2l-5.9 5.7l1.4 8.1l-7.2 -3.8l-7.2 3.8l1.4 -8.1l-5.9 -5.7l8.1 -1.2z" fill="#ffd23a" stroke="#b07a00" strokeWidth="1.2" strokeLinejoin="round" />
          </g>
        )
      case 'coin':
        return (
          <g>
            <circle cx="16" cy="16" r="12" fill="#ffd23a" stroke="#b07a00" strokeWidth="2" />
            <circle cx="16" cy="16" r="8" fill="none" stroke="#e8a800" strokeWidth="1.4" />
            <text x="16" y="21" textAnchor="middle" fontSize="13" fontWeight="700" fill="#b07a00">
              ¥
            </text>
          </g>
        )
    }
  })()
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      {g}
    </svg>
  )
}

/** A small stand-alone picture of a ripe crop (shop, warehouse, feed). */
export function CropIcon({ crop, size = 40 }: { crop: CropId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-26 -50 52 56" aria-hidden="true">
      <SceneDefs />
      <Ripe crop={crop} />
    </svg>
  )
}
