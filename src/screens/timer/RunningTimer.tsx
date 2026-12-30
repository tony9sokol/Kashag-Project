import type { StartWave, TestData } from '../../db/schema'
import { cancelWave, recordFinish } from '../../db/timerRepository'
import { getDeviceId } from '../../db/deviceId'
import { getNextBib, getStartedWaves } from '../../db/timerSelectors'
import { formatElapsedTime } from '../../lib/timeFormatting'
import { CountdownPanel } from './CountdownPanel'
import { FinishButton } from './FinishButton'
import { FinishList } from './FinishList'
import { StartedWaveList } from './StartedWaveList'
import { TimerControls } from './TimerControls'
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

export function RunningTimer({
  testData,
  currentTime,
  countdownWave,
  isRunning,
  canStart,
  canFinish,
  finishesBeforeStart,
}: RunningTimerProps) {
  const testId = testData.test.id
  const isFinishing = canFinish && (isRunning || finishesBeforeStart)
  const isTimingElsewhere = testData.test.timerDeviceId !== null && testData.test.timerDeviceId !== getDeviceId()
  return (
    <>
      {countdownWave ? (
        <CountdownPanel
          wave={countdownWave}
          currentTime={currentTime}
          onCancel={() => void cancelWave(countdownWave.id)}
        />
      ) : (
        canStart && <WavePicker testData={testData} takesTimer={canFinish} />
      )}
      {isRunning && <MasterClock testData={testData} currentTime={currentTime} />}
      <StartedWaveList waves={testData.waves} currentTime={currentTime} isReadOnly={!canStart} />
      {finishesBeforeStart && canFinish && !isRunning && countdownWave === null && (
        <p className="section-hint">
          ההזנקה עוד לא הגיעה לטלפון הזה. אפשר לרשום הגעות כרגיל, והזמנים יחושבו כשהיא תגיע.
        </p>
      )}
      {(canFinish || !canStart) && (
        <FinishButton
          isEnabled={isFinishing}
          disabledText={isTimingElsewhere && !finishesBeforeStart ? 'המדידה בטלפון אחר' : undefined}
          nextBib={getNextBib(testData.finishes)}
          onFinish={() => void recordFinish(testId, finishesBeforeStart)}
        />
      )}
      {canFinish && <TimerControls testData={testData} isRunning={isFinishing} />}
      <FinishList testData={testData} />
    </>
  )
}

// The big clock: time since the first start. Each start's own clock is on its chip below.
function MasterClock({ testData, currentTime }: { testData: TestData; currentTime: number }) {
  const startTimes = getStartedWaves(testData.waves, currentTime).map((wave) => wave.startedAt)
  if (startTimes.length === 0) return null
  return (
    <div className="master-clock" role="timer" aria-label="זמן מההזנקה הראשונה">
      <div className="master-clock-time">{formatElapsedTime(currentTime - Math.min(...startTimes))}</div>
      <div className="master-clock-label">{startTimes.length > 1 ? 'מההזנקה הראשונה' : 'זמן ריצה'}</div>
    </div>
  )
}
