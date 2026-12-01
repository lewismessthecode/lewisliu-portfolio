import { memo } from 'react'
import { isRed, type Card as CardT, type Suit } from './game'

/** Original card artwork (SVG, 72×100 units). */

const SUIT_PATH: Record<Suit, string> = {
  H: 'M5 9.4C5 9.4 0 5.7 0 2.9 0 1.2 1.2 0 2.7 0 3.8 0 4.6.7 5 1.6 5.4.7 6.2 0 7.3 0 8.8 0 10 1.2 10 2.9 10 5.7 5 9.4 5 9.4Z',
  D: 'M5 0 9.2 5 5 10 .8 5Z',
  S: 'M5 0C5 0 0 4 0 6.6 0 8 1.2 9 2.5 9 3.4 9 4.2 8.5 4.6 7.8L4 10H6L5.4 7.8C5.8 8.5 6.6 9 7.5 9 8.8 9 10 8 10 6.6 10 4 5 0 5 0Z',
  C: 'M5 0A2.5 2.5 0 0 0 2.6 3.2 2.5 2.5 0 1 0 4.3 7.4L3.7 10H6.3L5.7 7.4A2.5 2.5 0 1 0 7.4 3.2 2.5 2.5 0 0 0 5 0Z',
}

export const RANK_LABEL = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const RED = '#c8102e'
const BLACK = '#141414'

function Pip({ suit, x, y, size, flip = false }: { readonly suit: Suit; readonly x: number; readonly y: number; readonly size: number; readonly flip?: boolean }) {
  const s = size / 10
  return (
    <path
      d={SUIT_PATH[suit]}
      fill={isRed(suit) ? RED : BLACK}
      transform={`translate(${x - size / 2} ${y - size / 2}) scale(${s})${flip ? ' rotate(180 5 5)' : ''}`}
    />
  )
}

const L = 22
const C = 36
const R = 50
const PIPS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  2: [[C, 22], [C, 78]],
  3: [[C, 22], [C, 50], [C, 78]],
  4: [[L, 22], [R, 22], [L, 78], [R, 78]],
  5: [[L, 22], [R, 22], [C, 50], [L, 78], [R, 78]],
  6: [[L, 22], [R, 22], [L, 50], [R, 50], [L, 78], [R, 78]],
  7: [[L, 22], [R, 22], [C, 36], [L, 50], [R, 50], [L, 78], [R, 78]],
  8: [[L, 22], [R, 22], [C, 36], [L, 50], [R, 50], [C, 64], [L, 78], [R, 78]],
  9: [[L, 22], [R, 22], [L, 41], [R, 41], [C, 50], [L, 59], [R, 59], [L, 78], [R, 78]],
  10: [[L, 22], [R, 22], [C, 32], [L, 41], [R, 41], [L, 59], [R, 59], [C, 68], [L, 78], [R, 78]],
}

/** Original court figure: half-length portrait mirrored top/bottom, in suit colours. */
function Court({ suit, rank }: { readonly suit: Suit; readonly rank: number }) {
  const ink = isRed(suit) ? RED : '#1d2b6b'
  const robe = isRed(suit) ? '#e8433f' : '#2e4fb3'
  const half = (
    <g>
      {/* robe */}
      <path d="M17 50 C19 40 25 35 36 35 C47 35 53 40 55 50 Z" fill={robe} stroke="#1a1a1a" strokeWidth="0.6" />
      <path d="M31 35 L36 46 L41 35" fill="#f4c542" stroke="#1a1a1a" strokeWidth="0.5" />
      {/* face */}
      <circle cx="36" cy="28" r="6.3" fill="#f9dcc0" stroke="#1a1a1a" strokeWidth="0.6" />
      <path d="M33.6 27.4h1.2M37.2 27.4h1.2" stroke="#1a1a1a" strokeWidth="0.9" strokeLinecap="round" />
      <path d="M34 31.2 Q36 32.6 38 31.2" stroke="#9b3a2a" strokeWidth="0.7" fill="none" />
      {/* headwear */}
      {rank === 13 && <path d="M29 22 L30.5 15 L33.5 19 L36 13 L38.5 19 L41.5 15 L43 22 Z" fill="#f4c542" stroke="#1a1a1a" strokeWidth="0.6" />}
      {rank === 12 && (
        <>
          <path d="M29.5 22 Q36 14 42.5 22 Z" fill="#f4c542" stroke="#1a1a1a" strokeWidth="0.6" />
          <circle cx="36" cy="17.6" r="1.3" fill={ink} />
        </>
      )}
      {rank === 11 && <path d="M29 23 Q30 16 36 16 Q43 16 44 21 L47 22 L43 24 Q36 21 29 23 Z" fill={robe} stroke="#1a1a1a" strokeWidth="0.6" />}
      {/* held emblem */}
      <g transform="translate(43 38) scale(0.75)">
        <path d={SUIT_PATH[suit]} fill={isRed(suit) ? RED : BLACK} transform="scale(1)" />
      </g>
    </g>
  )
  return (
    <g>
      <rect x="13" y="13" width="46" height="74" rx="2" fill="#fff8e6" stroke={ink} strokeWidth="1" />
      <clipPath id={`court-${suit}${rank}`}>
        <rect x="13.5" y="13.5" width="45" height="73" />
      </clipPath>
      <g clipPath={`url(#court-${suit}${rank})`}>
        {half}
        <g transform="rotate(180 36 50)">{half}</g>
      </g>
      <line x1="14" y1="50" x2="58" y2="50" stroke={ink} strokeWidth="0.6" />
    </g>
  )
}

export type CardBack = 'lewis' | 'y1997' | 'waves' | 'lattice'
export const CARD_BACKS: ReadonlyArray<{ id: CardBack; label: string }> = [
  { id: 'lewis', label: 'Lewis 2000' },
  { id: 'y1997', label: 'Class of 1997' },
  { id: 'waves', label: 'Teal Waves' },
  { id: 'lattice', label: 'Red Lattice' },
]

function Back({ design }: { readonly design: CardBack }) {
  const id = `back-${design}`
  return (
    <g>
      <defs>
        {design === 'lewis' && (
          <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#0a246a" />
            <path d="M0 4L4 0L8 4L4 8Z" fill="#1d4a9c" />
            <circle cx="4" cy="4" r="0.9" fill="#a6caf0" />
          </pattern>
        )}
        {design === 'y1997' && (
          <pattern id={id} width="18" height="10" patternUnits="userSpaceOnUse">
            <rect width="18" height="10" fill="#5b1f6e" />
            <text x="9" y="7" fontSize="5" textAnchor="middle" fill="#c9a0e0" fontFamily="Tahoma, sans-serif" fontWeight="700">
              1997
            </text>
          </pattern>
        )}
        {design === 'waves' && (
          <pattern id={id} width="10" height="6" patternUnits="userSpaceOnUse">
            <rect width="10" height="6" fill="#0d6b6b" />
            <path d="M0 4 Q2.5 1 5 4 T10 4" fill="none" stroke="#6fd0c8" strokeWidth="0.9" />
          </pattern>
        )}
        {design === 'lattice' && (
          <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="#9b1b1b" />
            <path d="M0 0L6 6M6 0L0 6" stroke="#e57a6a" strokeWidth="0.7" />
          </pattern>
        )}
      </defs>
      <rect x="4" y="4" width="64" height="92" rx="3" fill={`url(#${id})`} stroke="#ffffff" strokeWidth="1.5" />
      {design === 'lewis' && (
        <g>
          <rect x="22" y="38" width="28" height="24" rx="2" fill="#d4d0c8" stroke="#ffffff" strokeWidth="1" />
          <rect x="25" y="41" width="22" height="15" fill="#3a6ea5" />
          <text x="36" y="52" fontSize="9" textAnchor="middle" fill="#fff" fontFamily="Georgia, serif" fontWeight="700">
            L
          </text>
        </g>
      )}
      {design === 'y1997' && (
        <circle cx="36" cy="50" r="12" fill="#5b1f6e" stroke="#f4c542" strokeWidth="1.2" />
      )}
      {design === 'y1997' && (
        <text x="36" y="53.5" fontSize="9" textAnchor="middle" fill="#f4c542" fontFamily="Georgia, serif" fontWeight="700">
          ’97
        </text>
      )}
    </g>
  )
}

export const CardView = memo(function CardView({ card, back }: { readonly card: CardT; readonly back: CardBack }) {
  return (
    <svg className="card-svg" viewBox="0 0 72 100" aria-label={card.up ? `${RANK_LABEL[card.rank]} of ${{ S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' }[card.suit]}` : 'face-down card'}>
      <rect x="0.5" y="0.5" width="71" height="99" rx="4.5" fill="#ffffff" stroke="#2a2a2a" strokeWidth="1" />
      {!card.up ? (
        <Back design={back} />
      ) : (
        <g>
          {[false, true].map((flip) => (
            <g key={String(flip)} transform={flip ? 'rotate(180 36 50)' : undefined}>
              <text x="7.5" y="14" fontSize="12.5" fontWeight="700" textAnchor="middle" fill={isRed(card.suit) ? RED : BLACK} fontFamily="Georgia, 'Times New Roman', serif">
                {RANK_LABEL[card.rank]}
              </text>
              <Pip suit={card.suit} x={7.5} y={22} size={8} />
            </g>
          ))}
          {card.rank === 1 && <Pip suit={card.suit} x={36} y={50} size={card.suit === 'S' ? 30 : 22} />}
          {card.rank >= 2 && card.rank <= 10 && PIPS[card.rank].map(([x, y], i) => <Pip key={i} suit={card.suit} x={x} y={y} size={11} flip={y > 50} />)}
          {card.rank >= 11 && <Court suit={card.suit} rank={card.rank} />}
        </g>
      )}
    </svg>
  )
})
