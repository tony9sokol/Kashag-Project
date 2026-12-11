import type { StartWave, TestData } from '../../db/schema'
import { cancelWave, recordFinish } from '../../db/timerRepository'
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
  isReadOnly: boolean
}

export function RunningTimer({ testData, currentTime, countdownWave, isRunning, isReadOnly }: RunningTimerProps) {
  const testId = testData.test.id
  return (
    <>
      {countdownWave ? (
        <CountdownPanel
          wave={countdownWave}
          currentTime={currentTime}
          onCancel={() => void cancelWave(countdownWave.id)}
        />
      ) : (
        !isReadOnly && <WavePicker testData={testData} />
      )}
      {isRunning && <MasterClock testData={testData} currentTime={currentTime} />}
      <StartedWaveList waves={testData.waves} currentTime={currentTime} isReadOnly={isReadOnly} />
      <FinishButton
        isEnabled={isRunning && !isReadOnly}
        nextBib={getNextBib(testData.finishes)}
        onFinish={() => void recordFinish(testId)}
      />
      {!isReadOnly && <TimerControls testData={testData} isRunning={isRunning} />}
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
