const TICK_COUNT = 12
const LIT_COUNT = 9
const HAND_ANGLE = ((LIT_COUNT - 1) * 2 * Math.PI) / TICK_COUNT

// The app's mark: a stopwatch on its way round. The files in public/icons are the same drawing.
export function AppMark() {
  return (
    <svg className="tick-ring" viewBox="0 0 200 200" aria-hidden="true">
      {Array.from({ length: TICK_COUNT }, (_, index) => {
        const angle = (index * 2 * Math.PI) / TICK_COUNT
        return (
          <line
            key={index}
            x1={100 + 70 * Math.sin(angle)}
            y1={100 - 70 * Math.cos(angle)}
            x2={100 + 92 * Math.sin(angle)}
            y2={100 - 92 * Math.cos(angle)}
            stroke={index < LIT_COUNT ? 'currentColor' : '#4a4842'}
            strokeWidth={12}
            strokeLinecap="round"
          />
        )
      })}
      <line
        x1={100}
        y1={100}
        x2={100 + 44 * Math.sin(HAND_ANGLE)}
        y2={100 - 44 * Math.cos(HAND_ANGLE)}
        stroke="#f2efe8"
        strokeWidth={12}
        strokeLinecap="round"
      />
      <circle cx={100} cy={100} r={12} fill="#f2efe8" />
    </svg>
  )
}
