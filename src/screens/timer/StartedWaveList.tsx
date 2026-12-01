import type { StartWave } from '../../db/schema'
import { cancelWave } from '../../db/timerRepository'
import { getStartedWaves } from '../../db/timerSelectors'
import { formatElapsedTime } from '../../lib/timeFormatting'
import { useTemporaryArming } from '../../lib/useTemporaryArming'

interface StartedWaveListProps {
  waves: StartWave[]
  currentTime: number
  isReadOnly: boolean
}

export function StartedWaveList({ waves, currentTime, isReadOnly }: StartedWaveListProps) {
  const { armedValue: waveArmedForCancel, arm, disarm } = useTemporaryArming<string>()
  const startedWaves = getStartedWaves(waves, currentTime)

  function handleWaveClick(waveId: string) {
    if (waveArmedForCancel !== waveId) {
      arm(waveId)
      return
    }
    disarm()
    void cancelWave(waveId)
  }

  if (startedWaves.length === 0) return null
  return (
    <div className="card chip-list" aria-label="הזנקות">
      {startedWaves.map((wave) => {
        const isArmed = waveArmedForCancel === wave.id
        return (
          <button
            key={wave.id}
            type="button"
            className={isArmed ? 'chip armed' : 'chip started'}
            disabled={isReadOnly}
            onClick={() => handleWaveClick(wave.id)}
          >
            <bdi>{wave.label}</bdi>
            {isArmed ? (
              <bdi>לבטל הזנקה?</bdi>
            ) : (
              <span className="chip-clock">{formatElapsedTime(currentTime - wave.startedAt)}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
