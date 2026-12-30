import { useState } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { Icon } from '../../components/Icon'
import type { StartWave, TestData } from '../../db/schema'
import { cancelWave, endMeasurement, recordFinish } from '../../db/timerRepository'
import { getNextBib, getStartedWaves } from '../../db/timerSelectors'
import { formatElapsedTime } from '../../lib/timeFormatting'
import { CountdownPanel } from './CountdownPanel'
import { FinishButton } from './FinishButton'
import { StartedWaveList } from './StartedWaveList'
import { TimerFinishes } from './TimerFinishes'
import { findWaitingCompanies } from './waitingCompanies'
import { findListedWaitingCompanies, findWaitingMarks } from './waitingSoldiers'
import { WavePicker } from './WavePicker'

interface RunningTimerProps {
  testData: TestData
  currentTime: number
  countdownWave: StartWave | null
  isRunning: boolean
  canStart: boolean
  canFinish: boolean
  // A phone that only finishes records even before the start reached it.
  finishesBeforeStart: boolean
}

export function RunningTimer(props: RunningTimerProps) {
  const { testData, currentTime, countdownWave, isRunning, canStart, canFinish, finishesBeforeStart } = props
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const isFinishing = canFinish && (isRunning || finishesBeforeStart)
  const countdown = countdownWave && (
    <CountdownPanel
      wave={countdownWave}
      currentTime={currentTime}
      isFullScreen={!isRunning && canStart}
      onCancel={() => void cancelWave(countdownWave.id)}
    />
  )

  if (!isRunning && canStart) return countdown ?? <WavePicker testData={testData} takesTimer={canFinish} />
  const picker = canFinish ? (
    isPickerOpen && <WavePicker testData={testData} onClose={() => setIsPickerOpen(false)} />
  ) : (
    // A phone that only starts has no finish button, so the next start stays in its place.
    <WavePicker testData={testData} takesTimer={false} />
  )
  return (
    <>
      {isRunning && <MasterClock testData={testData} currentTime={currentTime} />}
      <StartedWaveList waves={testData.waves} currentTime={currentTime} isReadOnly={!canStart} />
      {countdown ?? (canStart && picker)}
      {isFinishing && !isRunning && !countdown && (
        <p className="hint-text timer-hint">
          ההזנקה עוד לא הגיעה לטלפון הזה. אפשר לרשום הגעות כרגיל, והזמנים יחושבו כשהיא תגיע.
        </p>
      )}
      {isFinishing && (
        <MeasurementActions
          testData={testData}
          // While a start is being chosen or counted down, the way to another one is already open.
          onOpenPicker={!canStart || countdownWave || isPickerOpen ? null : () => setIsPickerOpen(true)}
        />
      )}
      <TimerFinishes testData={testData} canUndo={isFinishing} />
      {(canFinish || !canStart) && (
        <div className="timer-dock">
          <FinishButton
            isEnabled={isFinishing}
            nextBib={getNextBib(testData.finishes)}
            disabledReason={canFinish ? 'אחרי ההזנקה הראשונה' : 'המבחן סגור לעריכה'}
            onFinish={() => void recordFinish(testData.test.id, finishesBeforeStart)}
          />
        </div>
      )}
    </>
  )
}

interface MeasurementActionsProps {
  testData: TestData
  onOpenPicker: (() => void) | null
}

// Ending the measurement is always here, also when some companies never started.
function MeasurementActions({ testData, onOpenPicker }: MeasurementActionsProps) {
  const canStartMore = findWaitingCompanies(testData).length + findWaitingMarks(testData).length > 0
  const listedWaiting = findListedWaitingCompanies(testData)
  return (
    <div className="measurement-actions">
      <div className="button-row">
        {onOpenPicker && canStartMore && (
          <button type="button" className="button" onClick={onOpenPicker}>
            <Icon name="plus" size={20} />
            הזנקה נוספת
          </button>
        )}
        <ConfirmButton
          label="סיום מדידה"
          confirmationLabel="לחיצה נוספת לסיום"
          onConfirm={() => void endMeasurement(testData.test.id)}
          isDanger
        />
      </div>
      {onOpenPicker && listedWaiting.length > 0 && (
        <p className="hint-text">עוד לא זינקו: {listedWaiting.join(', ')}</p>
      )}
    </div>
  )
}

// The big clock: time since the first start. Each start's own clock is on its tile below.
function MasterClock({ testData, currentTime }: { testData: TestData; currentTime: number }) {
  const startTimes = getStartedWaves(testData.waves, currentTime).map((wave) => wave.startedAt)
  if (startTimes.length === 0) return null
  const time = formatElapsedTime(currentTime - Math.min(...startTimes))
  return (
    <div className="master-clock" role="timer" aria-label="זמן מההזנקה הראשונה">
      <div className={`master-clock-time ${time.length > 5 ? 'is-long' : ''}`.trim()}>{time}</div>
      <div className="hint-text">{startTimes.length > 1 ? 'מההזנקה הראשונה' : 'זמן ריצה'}</div>
    </div>
  )
}
