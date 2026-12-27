import { useState } from 'react'
import { Sheet } from '../../components/Sheet'
import type { StartWave } from '../../db/schema'
import { cancelWave } from '../../db/timerRepository'
import { getStartedWaves } from '../../db/timerSelectors'
import { formatClockTime, formatElapsedTime } from '../../lib/timeFormatting'
import { describeWave } from './waveSelection'

interface StartedWaveListProps {
  waves: StartWave[]
  currentTime: number
  isReadOnly: boolean
}

export function StartedWaveList({ waves, currentTime, isReadOnly }: StartedWaveListProps) {
  const [openWaveId, setOpenWaveId] = useState<string | null>(null)
  const startedWaves = getStartedWaves(waves, currentTime)
  const openWave = startedWaves.find((wave) => wave.id === openWaveId)
  const nameOf = (wave: StartWave) => describeWave(wave.companies ?? [], wave.markGroups, wave.label)

  if (startedWaves.length === 0) return null
  return (
    <>
      <ul className="wave-row" aria-label="הזנקות">
        {startedWaves.map((wave) => (
          <li key={wave.id}>
            <button type="button" className="wave-tile" disabled={isReadOnly} onClick={() => setOpenWaveId(wave.id)}>
              <span className="wave-name">{nameOf(wave)}</span>
              <span className="wave-clock">{formatElapsedTime(currentTime - wave.startedAt)}</span>
            </button>
          </li>
        ))}
      </ul>
      {openWave && !isReadOnly && (
        <Sheet title={nameOf(openWave)} onClose={() => setOpenWaveId(null)}>
          <p>
            ההזנקה הייתה בשעה <span className="number">{formatClockTime(openWave.startedAt)}</span>.
          </p>
          <p className="hint-text">
            ביטול מיועד להזנקה בטעות. מי שזינק בה יישאר בלי זמן ריצה עד שמזניקים אותו שוב. מספרי הסיום שנרשמו נשארים.
          </p>
          <button
            type="button"
            className="button danger"
            onClick={() => {
              setOpenWaveId(null)
              void cancelWave(openWave.id)
            }}
          >
            ביטול ההזנקה
          </button>
        </Sheet>
      )}
    </>
  )
}
