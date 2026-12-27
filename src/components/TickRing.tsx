interface TickRingProps {
  tickCount: number
  litCount: number
}

const MUTED_TICK = '#3a3935'

// The stopwatch ring: the app's mark, the countdown and the loading sign. Lit ticks take the
// surrounding text colour.
export function TickRing({ tickCount, litCount }: TickRingProps) {
  const isFine = tickCount > 12
  return (
    <svg className="tick-ring" viewBox="0 0 200 200" aria-hidden="true">
      {Array.from({ length: tickCount }, (_, index) => {
        const angle = (index * 2 * Math.PI) / tickCount
        const isLong = isFine && index % 5 === 0
        const inner = isFine ? (isLong ? 83 : 88) : 66
        const outer = isFine ? 97 : 93
        return (
          <line
            key={index}
            x1={100 + inner * Math.sin(angle)}
            y1={100 - inner * Math.cos(angle)}
            x2={100 + outer * Math.sin(angle)}
            y2={100 - outer * Math.cos(angle)}
            stroke={index < litCount ? 'currentColor' : MUTED_TICK}
            strokeWidth={isFine ? (isLong ? 2.6 : 1.8) : 12}
            strokeLinecap="round"
          />
        )
      })}
    </svg>
  )
}
