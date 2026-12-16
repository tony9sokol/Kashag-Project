import { useTestContext } from '../../app/testContext'
import { getDeviceId } from '../../db/deviceId'
import type { StartWave, TestData } from '../../db/schema'
import { getActiveWaves, getCountdownWave, getStartedWaves } from '../../db/timerSelectors'
import { unlockAudio } from '../../lib/deviceFeedback'
import { useScreenWakeLock } from '../../lib/useScreenWakeLock'
import { MeasurementSummary } from './MeasurementSummary'
import { RunningTimer } from './RunningTimer'
import { TakeOverCard } from './TakeOverCard'
import { useCountdownSignals } from './useCountdownSignals'
import { useTimerClock } from './useTimerClock'

const START_SIGNAL_GRACE_MILLISECONDS = 1500

export function TimerScreen() {
  const { testData, isReadOnly } = useTestContext()
  const currentTime = useTimerClock(findLatestStartTime(testData.waves))
  const countdownWave = getCountdownWave(testData.waves, currentTime)
  const isRunning = getStartedWaves(testData.waves, currentTime).length > 0 && testData.test.timerEndedAt === null
  const isWatching = isTimerOnOtherDevice(testData)
  useScreenWakeLock(isRunning || countdownWave !== null)
  // Only the measuring phone beeps.
  useCountdownSignals(isWatching ? null : (findSignalledWave(testData.waves, currentTime)?.startedAt ?? null))

  if (testData.test.timerEndedAt !== null) return <MeasurementSummary testData={testData} isReadOnly={isReadOnly} />
  return (
    <section aria-label="טיימר" onPointerDownCapture={unlockAudio}>
      {isWatching && !isReadOnly && <TakeOverCard testData={testData} />}
      <RunningTimer
        testData={testData}
        currentTime={currentTime}
        countdownWave={countdownWave}
        isRunning={isRunning}
        isReadOnly={isReadOnly || isWatching}
      />
    </section>
  )
}

function findLatestStartTime(waves: StartWave[]): number | null {
  const startTimes = getActiveWaves(waves).map((wave) => wave.startedAt)
  return startTimes.length === 0 ? null : Math.max(...startTimes)
}

function isTimerOnOtherDevice(testData: TestData): boolean {
  return testData.test.timerDeviceId !== null && testData.test.timerDeviceId !== getDeviceId()
}

function findSignalledWave(waves: StartWave[], currentTime: number): StartWave | null {
  return getActiveWaves(waves).find((wave) => wave.startedAt > currentTime - START_SIGNAL_GRACE_MILLISECONDS) ?? null
}
