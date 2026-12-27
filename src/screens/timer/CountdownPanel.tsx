import { TickRing } from '../../components/TickRing'
import type { StartWave } from '../../db/schema'
import { COUNTDOWN_SECONDS } from '../../db/timerRepository'
import { describeWave } from './waveSelection'

const MILLISECONDS_PER_SECOND = 1000
const RING_TICKS = 60

interface CountdownPanelProps {
  wave: StartWave
  currentTime: number
  // The first start takes the whole screen. While others are running it is a card instead,
  // so the finish button stays in reach for whoever arrives meanwhile.
  isFullScreen: boolean
  onCancel: () => void
}

export function CountdownPanel({ wave, currentTime, isFullScreen, onCancel }: CountdownPanelProps) {
  const millisecondsLeft = Math.max(0, wave.startedAt - currentTime)
  const secondsLeft = Math.max(1, Math.ceil(millisecondsLeft / MILLISECONDS_PER_SECOND))
  const litTicks = Math.ceil((millisecondsLeft / (COUNTDOWN_SECONDS * MILLISECONDS_PER_SECOND)) * RING_TICKS)
  return (
    <div className={isFullScreen ? 'countdown-screen' : 'countdown-card'} role="timer" aria-label="ספירה לאחור להזנקה">
      <div className="countdown-groups">
        <span className="hint-text">מזנקים</span>
        <b>{describeWave(wave.companies ?? [], wave.markGroups, wave.label)}</b>
      </div>
      <div className="countdown-dial">
        <TickRing tickCount={RING_TICKS} litCount={litTicks} />
        <span className="countdown-number">{secondsLeft}</span>
      </div>
      <button type="button" className="button danger countdown-cancel" onClick={onCancel}>
        ביטול ההזנקה
      </button>
    </div>
  )
}
