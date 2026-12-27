import { useState } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { Icon } from '../../components/Icon'
import type { StartWave, TestData } from '../../db/schema'
import { cancelWave, endMeasurement, recordFinish } from '../../db/timerRepository'
import { getNextBib, getStartedWaves } from '../../db/timerSelectors'
import { formatElapsedTime } from '../../lib/timeFormatting'
import { CountdownPanel } from './CountdownPanel'
import { FinishButton } from './FinishButton'
import { LatestFinishes } from './LatestFinishes'
import { StartedWaveList } from './StartedWaveList'
import { findWaitingCompanies } from './waitingCompanies'
import { findListedWaitingCompanies } from './waitingSoldiers'
import { WavePicker } from './WavePicker'

interface RunningTimerProps {
  testData: TestData
  currentTime: number
  countdownWave: StartWave | null
  isRunning: boolean
  isReadOnly: boolean
  readOnlyReason: string
}

export function RunningTimer(props: RunningTimerProps) {
  const { testData, currentTime, countdownWave, isRunning, isReadOnly, readOnlyReason } = props
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const countdown = countdownWave && (
    <CountdownPanel
      wave={countdownWave}
      currentTime={currentTime}
      isFullScreen={!isRunning}
      onCancel={() => void cancelWave(countdownWave.id)}
    />
  )

  if (!isRunning && !isReadOnly) return countdown ?? <WavePicker testData={testData} />
  return (
    <>
      {isRunning && <MasterClock testData={testData} currentTime={currentTime} />}
      {countdown ??
        (isPickerOpen && !isReadOnly ? (
          <WavePicker testData={testData} onClose={() => setIsPickerOpen(false)} />
        ) : (
          <>
            <StartedWaveList waves={testData.waves} currentTime={currentTime} isReadOnly={isReadOnly} />
            {!isReadOnly && <NextStepRow testData={testData} onOpenPicker={() => setIsPickerOpen(true)} />}
          </>
        ))}
      <LatestFinishes testData={testData} canUndo={!isReadOnly} />
      <div className="timer-dock">
        <FinishButton
          isEnabled={isRunning && !isReadOnly}
          nextBib={getNextBib(testData.finishes)}
          disabledReason={isReadOnly ? readOnlyReason : 'אחרי ההזנקה הראשונה'}
          onFinish={() => void recordFinish(testData.test.id)}
        />
      </div>
    </>
  )
}

// Another start while someone on the list still waits; once everyone listed is off, ending
// the measurement joins it.
function NextStepRow({ testData, onOpenPicker }: { testData: TestData; onOpenPicker: () => void }) {
  const canStartMore = findWaitingCompanies(testData).length > 0
  const listedWaiting = findListedWaitingCompanies(testData)
  return (
    <div className="button-row">
      {canStartMore && (
        <button type="button" className="button" onClick={onOpenPicker}>
          <Icon name="plus" size={20} />
          <span>הזנקה נוספת</span>
          {listedWaiting.length > 0 && <span className="button-detail">ממתינות: {listedWaiting.join(', ')}</span>}
        </button>
      )}
      {listedWaiting.length === 0 && (
        <ConfirmButton
          label="סיום מדידה"
          confirmationLabel="לחיצה נוספת לסיום"
          onConfirm={() => void endMeasurement(testData.test.id)}
          isDanger
        />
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
