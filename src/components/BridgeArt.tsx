import { useId, useMemo } from 'react'
import { cn } from '@/lib/format'

/**
 * Most ImpactBridge – znak przewodni zamiast dekoracyjnej kuli.
 * Łuk przęsła (jak łuk w logo) łączy dwa przyczółki: organizację społeczną i jej wspierających
 * (grantodawców, firmy). Liny nośne, pomost i odbicie w „wodzie” pod spodem.
 * Opcjonalnie świetlny punkt przechodzi po łuku z jednej strony na drugą – wsparcie, które dociera do celu.
 *
 * Warianty: `glossy` – błyszcząca rura w kolorach marki (na jasnym tle),
 *           `line`   – cienki rysunek konturowy (na granacie albo jako tło).
 */
type Props = {
  variant?: 'glossy' | 'line'
  tone?: 'navy' | 'white'
  className?: string
  labels?: [string, string]
  travel?: boolean
  reflection?: boolean
  style?: React.CSSProperties
}

// łuk: krzywa Béziera 3. stopnia, przyczółki na pomoście (y = 300)
const P0 = [70, 300], P1 = [200, 18], P2 = [600, 18], P3 = [730, 300]
const ARC = `M${P0} C${P1} ${P2} ${P3}`
function at(t: number) {
  const u = 1 - t
  const x = u ** 3 * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t ** 3 * P3[0]
  const y = u ** 3 * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t ** 3 * P3[1]
  return [x, y]
}

export function BridgeArt({ variant = 'glossy', tone = 'navy', className, labels, travel, reflection = true, style }: Props) {
  const id = useId().replace(/:/g, '')
  const cables = useMemo(() => Array.from({ length: 15 }, (_, i) => at((i + 1) / 16)), [])
  const reduce = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const ink = tone === 'white' ? '#FFFFFF' : '#0A1F44'
  const glossy = variant === 'glossy'

  const span = (
    <>
      {/* liny nośne */}
      {cables.map(([x, y], i) => <line key={i} x1={x} y1={y + (glossy ? 9 : 2)} x2={x} y2={300} stroke={glossy ? '#1E4DB7' : ink} strokeOpacity={glossy ? 0.35 : 0.3} strokeWidth={glossy ? 2 : 1} vectorEffect={glossy ? undefined : 'non-scaling-stroke'} />)}
      {/* pomost */}
      <path d="M0 300 H800" stroke={glossy ? `url(#${id}-deck)` : ink} strokeOpacity={glossy ? 1 : 0.45} strokeWidth={glossy ? 7 : 1.5} strokeLinecap="round" vectorEffect={glossy ? undefined : 'non-scaling-stroke'} />
      {/* łuk */}
      {glossy ? <>
        <path d={ARC} fill="none" stroke={`url(#${id}-tube)`} strokeWidth="24" strokeLinecap="round" />
        <path d={ARC} fill="none" stroke="#FFFFFF" strokeOpacity=".55" strokeWidth="4" strokeLinecap="round" transform="translate(0 -6)" style={{ mixBlendMode: 'screen' }} />
        <path d={ARC} fill="none" stroke="#0A1F44" strokeOpacity=".25" strokeWidth="6" strokeLinecap="round" transform="translate(0 8)" />
      </> : <path d={ARC} fill="none" stroke={ink} strokeOpacity=".8" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
      {/* przyczółki */}
      {[P0, P3].map(([x], i) => <rect key={i} x={x - (glossy ? 11 : 4)} y={292} width={glossy ? 22 : 8} height={glossy ? 54 : 30} rx={glossy ? 11 : 4} fill={glossy ? '#0A1F44' : ink} fillOpacity={glossy ? 1 : 0.6} />)}
    </>
  )

  return (
    <svg viewBox="0 0 800 420" className={cn('ib-deco pointer-events-none select-none', className)} style={style} aria-hidden="true" role="presentation">
      <defs>
        <linearGradient id={`${id}-tube`} x1="0" y1="0" x2="800" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0A1F44" /><stop offset=".22" stopColor="#1E4DB7" /><stop offset=".5" stopColor="#8DB4FF" /><stop offset=".78" stopColor="#2F6BFF" /><stop offset="1" stopColor="#12306B" />
        </linearGradient>
        <linearGradient id={`${id}-deck`} x1="0" y1="0" x2="800" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0A1F44" stopOpacity="0" /><stop offset=".12" stopColor="#0A1F44" /><stop offset=".88" stopColor="#0A1F44" /><stop offset="1" stopColor="#0A1F44" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-fade`} x1="0" y1="300" x2="0" y2="420" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-mask`}><rect x="0" y="300" width="800" height="120" fill={`url(#${id}-fade)`} /></mask>
        <radialGradient id={`${id}-spark`}><stop offset="0" stopColor="#fff" /><stop offset=".35" stopColor="#BFD3FF" /><stop offset="1" stopColor="#2F6BFF" stopOpacity="0" /></radialGradient>
      </defs>

      {/* odbicie w wodzie */}
      {reflection && <g mask={`url(#${id}-mask)`}><g transform="translate(0 600) scale(1 -1)">{span}</g></g>}
      {span}

      {/* wsparcie w drodze: świetlny punkt po łuku */}
      {travel && (reduce
        ? <circle cx={at(0.62)[0]} cy={at(0.62)[1]} r="16" fill={`url(#${id}-spark)`} />
        : <circle r="16" fill={`url(#${id}-spark)`}><animateMotion dur="5.5s" repeatCount="indefinite" path={ARC} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".45 0 .55 1" /></circle>)}

      {labels && <>
        <text x={P0[0] - 12} y="372" textAnchor="start" className="font-display" fontSize="17" fill={ink} fillOpacity=".75">{labels[0]}</text>
        <text x={P3[0] + 12} y="372" textAnchor="end" className="font-display" fontSize="17" fill={ink} fillOpacity=".75">{labels[1]}</text>
      </>}
    </svg>
  )
}
