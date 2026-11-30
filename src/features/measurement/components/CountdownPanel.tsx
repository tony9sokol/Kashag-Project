import type { Countdown } from '../measurement'
import { useCountdown } from '../useCountdown'

interface CountdownPanelProps {
  countdown: Countdown
  onComplete: () => void
  onCancel: () => void
}

export function CountdownPanel({ countdown, onComplete, onCancel }: CountdownPanelProps) {
  const secondsLeft = useCountdown(countdown, onComplete)

  return (
    <div className="card countdown" role="timer" aria-label="ספירה לאחור להזנקה">
      <div className="countdown-number">{secondsLeft}</div>
      <div className="countdown-groups">הזנקה: {countdown.groupNames.join(', ')}</div>
      <button type="button" className="countdown-cancel" onClick={onCancel}>
        ביטול הזנקה
      </button>
    </div>
  )
}
