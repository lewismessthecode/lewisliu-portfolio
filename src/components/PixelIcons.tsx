/** Crisp 16x16 pixel-art SVG icons aligned with the Win98 desktop style, plus authentic QQ & QQ Pet sprites. */

export function PixelMineIcon({ className = '' }: { readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="7" y="1" width="2" height="2" fill="#1b1b1b" />
      <rect x="7" y="13" width="2" height="2" fill="#1b1b1b" />
      <rect x="1" y="7" width="2" height="2" fill="#1b1b1b" />
      <rect x="13" y="7" width="2" height="2" fill="#1b1b1b" />
      <rect x="3" y="3" width="2" height="2" fill="#1b1b1b" />
      <rect x="11" y="3" width="2" height="2" fill="#1b1b1b" />
      <rect x="3" y="11" width="2" height="2" fill="#1b1b1b" />
      <rect x="11" y="11" width="2" height="2" fill="#1b1b1b" />
      <rect x="5" y="3" width="6" height="10" fill="#1b1b1b" />
      <rect x="3" y="5" width="10" height="6" fill="#1b1b1b" />
      <rect x="4" y="4" width="8" height="8" fill="#1b1b1b" />
      <rect x="5" y="4" width="6" height="8" fill="#3b3f46" />
      <rect x="4" y="5" width="8" height="6" fill="#3b3f46" />
      <rect x="5" y="5" width="2" height="2" fill="#ffffff" />
      <rect x="8" y="8" width="2" height="2" fill="#d93829" />
    </svg>
  )
}

export function PixelSnakeIcon({ className = '' }: { readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="3" y="2" width="8" height="4" fill="#172f2a" />
      <rect x="2" y="3" width="4" height="5" fill="#172f2a" />
      <rect x="3" y="6" width="8" height="4" fill="#172f2a" />
      <rect x="8" y="8" width="4" height="5" fill="#172f2a" />
      <rect x="3" y="11" width="8" height="4" fill="#172f2a" />
      <rect x="4" y="3" width="6" height="2" fill="#52b847" />
      <rect x="3" y="4" width="2" height="3" fill="#52b847" />
      <rect x="4" y="7" width="6" height="2" fill="#52b847" />
      <rect x="9" y="8" width="2" height="4" fill="#449e3b" />
      <rect x="4" y="12" width="6" height="2" fill="#449e3b" />
      <rect x="5" y="3" width="2" height="1" fill="#a8eb7a" />
      <rect x="6" y="7" width="2" height="1" fill="#a8eb7a" />
      <rect x="9" y="3" width="1" height="1" fill="#ffffff" />
      <rect x="11" y="4" width="2" height="1" fill="#d93829" />
      <rect x="12" y="11" width="3" height="3" fill="#172f2a" />
      <rect x="13" y="12" width="1" height="1" fill="#ff4d3d" />
      <rect x="13" y="10" width="1" height="1" fill="#52b847" />
    </svg>
  )
}

export function PixelExplorerIcon({ className = '' }: { readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="2" width="6" height="2" fill="#172f2a" />
      <rect x="1" y="4" width="12" height="9" fill="#172f2a" />
      <rect x="2" y="3" width="4" height="1" fill="#e4c872" />
      <rect x="2" y="5" width="10" height="7" fill="#e4c872" />
      <rect x="2" y="5" width="10" height="1" fill="#fff1bf" />
      <rect x="7" y="6" width="6" height="6" fill="#172f2a" />
      <rect x="8" y="7" width="4" height="4" fill="#6ab7ff" />
      <rect x="9" y="8" width="1" height="1" fill="#ffffff" />
      <rect x="12" y="11" width="2" height="2" fill="#172f2a" />
      <rect x="13" y="12" width="2" height="2" fill="#2c4e8a" />
    </svg>
  )
}

export function PixelTetrisIcon({ className = '' }: { readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="2" y="2" width="12" height="12" fill="#172f2a" />
      <rect x="3" y="3" width="10" height="10" fill="#101a28" />
      <rect x="4" y="4" width="2" height="2" fill="#38bdf8" />
      <rect x="6" y="4" width="2" height="2" fill="#38bdf8" />
      <rect x="8" y="4" width="2" height="2" fill="#38bdf8" />
      <rect x="6" y="6" width="2" height="2" fill="#0284c7" />
      <rect x="4" y="9" width="2" height="2" fill="#facc15" />
      <rect x="6" y="9" width="2" height="2" fill="#facc15" />
      <rect x="4" y="11" width="2" height="2" fill="#eab308" />
      <rect x="6" y="11" width="2" height="2" fill="#eab308" />
      <rect x="9" y="8" width="2" height="2" fill="#ef4444" />
      <rect x="9" y="10" width="2" height="2" fill="#ef4444" />
      <rect x="11" y="10" width="2" height="2" fill="#dc2626" />
      <rect x="11" y="12" width="2" height="1" fill="#dc2626" />
    </svg>
  )
}

export function PixelSpeakerIcon({
  state,
  className = '',
}: {
  readonly state: 'off' | 'loading' | 'playing'
  readonly className?: string
}) {
  return (
    <svg className={className} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      {/* Classic Win98 16x16 Speaker Cone */}
      <rect x="2" y="6" width="3" height="4" fill="#404040" />
      <rect x="3" y="7" width="2" height="2" fill="#808080" />
      <rect x="5" y="5" width="1" height="6" fill="#404040" />
      <rect x="6" y="4" width="1" height="8" fill="#404040" />
      <rect x="7" y="3" width="2" height="10" fill="#202020" />
      <rect x="6" y="5" width="1" height="6" fill="#c0c0c0" />
      {state === 'playing' && (
        <>
          <rect x="10" y="6" width="1" height="4" fill="#0a246a" />
          <rect x="11" y="5" width="1" height="1" fill="#0a246a" />
          <rect x="11" y="10" width="1" height="1" fill="#0a246a" />
          <rect x="13" y="4" width="1" height="8" fill="#008080" />
        </>
      )}
      {state === 'loading' && (
        <>
          <rect x="10" y="7" width="1" height="2" fill="#b45309" />
          <rect x="12" y="7" width="1" height="2" fill="#b45309" />
        </>
      )}
      {state === 'off' && (
        <>
          <rect x="10" y="6" width="1" height="1" fill="#991b1b" />
          <rect x="11" y="7" width="1" height="1" fill="#991b1b" />
          <rect x="12" y="8" width="1" height="1" fill="#991b1b" />
          <rect x="13" y="9" width="1" height="1" fill="#991b1b" />
          <rect x="13" y="6" width="1" height="1" fill="#991b1b" />
          <rect x="12" y="7" width="1" height="1" fill="#991b1b" />
          <rect x="11" y="8" width="1" height="1" fill="#991b1b" />
          <rect x="10" y="9" width="1" height="1" fill="#991b1b" />
        </>
      )}
    </svg>
  )
}

export function PixelQQIcon({ className = '' }: { readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="4" y="1" width="8" height="13" fill="#141821" />
      <rect x="3" y="3" width="10" height="9" fill="#141821" />
      <rect x="2" y="7" width="12" height="4" fill="#141821" />
      <rect x="5" y="3" width="6" height="4" fill="#ffffff" />
      <rect x="5" y="9" width="6" height="4" fill="#ffffff" />
      <rect x="5" y="4" width="1" height="2" fill="#141821" />
      <rect x="10" y="4" width="1" height="2" fill="#141821" />
      <rect x="6" y="6" width="4" height="2" fill="#f59e0b" />
      <rect x="4" y="8" width="8" height="2" fill="#e11d48" />
      <rect x="10" y="10" width="2" height="2" fill="#be123c" />
      <rect x="4" y="14" width="3" height="1" fill="#f59e0b" />
      <rect x="9" y="14" width="3" height="1" fill="#f59e0b" />
    </svg>
  )
}

/**
 * Classic plump QQ Pet penguin inspired by the reference screenshots:
 * round black silhouette, large touching OO eyes, orange beak, sky-blue (or pink) scarf,
 * and golden 5-point star badge on the chest.
 */
export function ClassicQQPetPenguin({
  mood,
  variant = 'boy',
}: {
  readonly mood: 'idle' | 'happy' | 'music' | 'sleep'
  readonly variant?: 'boy' | 'girl'
}) {
  const scarf = variant === 'girl' ? '#e78ac3' : '#72cae8'
  const scarfDark = variant === 'girl' ? '#c55b9b' : '#409dc2'

  if (mood === 'sleep') {
    return (
      <svg className="qqpet-sprite" viewBox="0 0 64 64" aria-hidden="true">
        {/* Shadow */}
        <ellipse cx="32" cy="54" rx="22" ry="5" fill="rgba(0,0,0,0.18)" />
        {/* Lying down cute penguin (inspired by reference) */}
        <ellipse cx="20" cy="49" rx="5" ry="3.5" fill="#f59e0b" stroke="#92400e" strokeWidth="1.2" />
        <ellipse cx="42" cy="49" rx="5" ry="3.5" fill="#f59e0b" stroke="#92400e" strokeWidth="1.2" />
        <ellipse cx="32" cy="44" rx="20" ry="12" fill="#15181f" />
        {/* Blue/pink scarf stripe */}
        <path d="M24 33 C25 40, 26 49, 25 55" stroke={scarf} strokeWidth="4" fill="none" />
        {/* White sleeping face */}
        <ellipse cx="34" cy="44" rx="11" ry="8" fill="#ffffff" />
        {/* Closed sleepy eyes */}
        <path d="M27 42 Q30 45 33 42" stroke="#15181f" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M36 42 Q39 45 42 42" stroke="#15181f" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        {/* Small beak */}
        <ellipse cx="34.5" cy="47.5" rx="4" ry="2" fill="#f59e0b" stroke="#b45309" strokeWidth="1" />
      </svg>
    )
  }

  return (
    <svg className="qqpet-sprite" viewBox="0 0 64 64" aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="32" cy="58" rx="17" ry="4" fill="rgba(0,0,0,0.18)" />

      {/* Plump webbed feet */}
      <ellipse cx="23" cy="55" rx="7.5" ry="3.8" fill="#fb923c" stroke="#b45309" strokeWidth="1.3" />
      <ellipse cx="41" cy="55" rx="7.5" ry="3.8" fill="#fb923c" stroke="#b45309" strokeWidth="1.3" />

      {/* Flippers */}
      <path d="M13 33 C7 39, 6 47, 11 49 C14 50, 17 44, 17 37 Z" fill="#15181f" />
      <path d="M51 33 C57 39, 58 47, 53 49 C50 50, 47 44, 47 37 Z" fill="#15181f" />

      {/* Plump round penguin body */}
      <ellipse cx="32" cy="36" rx="20" ry="20" fill="#15181f" />
      <ellipse cx="32" cy="24" rx="17.5" ry="15.5" fill="#15181f" />

      {/* Optional girl pink bow */}
      {variant === 'girl' && (
        <g transform="translate(39, 6) rotate(16)">
          <path d="M0 4 L-7 0 L-6 8 Z" fill="#e879c0" stroke="#a21caf" strokeWidth="1" />
          <path d="M0 4 L7 0 L6 8 Z" fill="#e879c0" stroke="#a21caf" strokeWidth="1" />
          <circle cx="0" cy="4" r="2.2" fill="#f472b6" stroke="#a21caf" strokeWidth="1" />
        </g>
      )}

      {/* White belly */}
      <ellipse cx="32" cy="43" rx="14" ry="12" fill="#ffffff" />
      <ellipse cx="32" cy="44" rx="12" ry="10.5" fill="#f8fafc" />

      {/* Big touching OO eyes */}
      <ellipse cx="26.5" cy="22" rx="6.2" ry="7.6" fill="#ffffff" />
      <ellipse cx="37.5" cy="22" rx="6.2" ry="7.6" fill="#ffffff" />
      {mood === 'happy' ? (
        <>
          <circle cx="28" cy="22.5" r="3.4" fill="#111827" />
          <circle cx="36" cy="22.5" r="3.4" fill="#111827" />
          <circle cx="29" cy="21" r="1.2" fill="#ffffff" />
          <circle cx="37" cy="21" r="1.2" fill="#ffffff" />
        </>
      ) : (
        <>
          <ellipse cx="28.3" cy="22.5" rx="3.1" ry="4.2" fill="#111827" />
          <ellipse cx="35.7" cy="22.5" rx="3.1" ry="4.2" fill="#111827" />
          <circle cx="29.3" cy="20.6" r="1.1" fill="#ffffff" />
          <circle cx="36.7" cy="20.6" r="1.1" fill="#ffffff" />
        </>
      )}

      {/* Beak */}
      {mood === 'happy' ? (
        <>
          <path d="M25 27 Q32 24 39 27 Q32 34 25 27 Z" fill="#fb923c" stroke="#b45309" strokeWidth="1.1" />
          <path d="M28 28 Q32 34 36 28 Z" fill="#fb7185" />
        </>
      ) : (
        <ellipse cx="32" cy="28" rx="6.5" ry="2.8" fill="#fb923c" stroke="#b45309" strokeWidth="1.1" />
      )}

      {/* Scarf wrapped around neck */}
      <path
        d="M14 31 C20 36, 44 36, 50 31 L48 35.5 C42 40, 22 40, 16 35.5 Z"
        fill={scarf}
        stroke={scarfDark}
        strokeWidth="1.1"
      />
      {variant === 'girl' && (
        <path d="M23 36 L20 43 L26 44 L27 37 Z" fill={scarf} stroke={scarfDark} strokeWidth="1" />
      )}

      {/* Golden 5-point star badge on chest */}
      <polygon
        points="40,38 41.6,41.4 45.4,41.9 42.6,44.4 43.3,48.1 40,46.3 36.7,48.1 37.4,44.4 34.6,41.9 38.4,41.4"
        fill="#facc15"
        stroke="#b45309"
        strokeWidth="1"
      />
    </svg>
  )
}
