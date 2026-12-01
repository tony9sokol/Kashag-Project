import type { StartWave } from '../../db/schema'

const MILLISECONDS_PER_SECOND = 1000

interface CountdownPanelProps {
  wave: StartWave
  currentTime: number
  onCancel: () => void
}

export function CountdownPanel({ wave, currentTime, onCancel }: CountdownPanelProps) {
  const secondsLeft = Math.max(1, Math.ceil((wave.startedAt - currentTime) / MILLISECONDS_PER_SECOND))
  return (
    <div className="card countdown" role="timer" aria-label="ספירה לאחור להזנקה">
      <div className="countdown-number">{secondsLeft}</div>
      <div className="countdown-groups">הזנקה: {wave.label}</div>
      <button type="button" className="countdown-cancel" onClick={onCancel}>
        ביטול הזנקה
      </button>
    </div>
  )
}
