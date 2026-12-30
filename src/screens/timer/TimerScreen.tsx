import { useTestContext } from '../../app/testContext'
import { getDeviceId } from '../../db/deviceId'
import type { StartWave, TestData } from '../../db/schema'
import { getActiveWaves, getCountdownWave, getLiveFinishes, getStartedWaves } from '../../db/timerSelectors'
import { unlockAudio } from '../../lib/deviceFeedback'
import { useScreenWakeLock } from '../../lib/useScreenWakeLock'
import { MeasurementSummary } from './MeasurementSummary'
import { RunningTimer } from './RunningTimer'
import { TakeOverCard } from './TakeOverCard'
import { TimerRolePicker } from './TimerRolePicker'
import { useCountdownSignals } from './useCountdownSignals'
import { useTimerClock } from './useTimerClock'
import { useTimerRole } from './timerRole'

const START_SIGNAL_GRACE_MILLISECONDS = 1500

export function TimerScreen() {
  const { testData, isReadOnly } = useTestContext()
  const [role, setRole] = useTimerRole(testData.test.id)
  const currentTime = useTimerClock(findLatestStartTime(testData.waves))
  const countdownWave = getCountdownWave(testData.waves, currentTime)
  const hasStarted = getStartedWaves(testData.waves, currentTime).length > 0
  const isEnded = testData.test.timerEndedAt !== null
  const isRunning = hasStarted && !isEnded
  const isOtherPhoneTiming = isTimerOnOtherDevice(testData)
  // With one phone doing both, a phone whose timer is elsewhere only watches. A phone that
  // only starts can start whoever times; a phone that only finishes always records, also
  // when a start phone left on מזניק ועוצר took the timer first.
  const canStart = !isReadOnly && (role === 'start' || (role === 'both' && !isOtherPhoneTiming))
  const canFinish = !isReadOnly && (role === 'finish' || (role === 'both' && !isOtherPhoneTiming))
  useScreenWakeLock(isRunning || countdownWave !== null || (role === 'finish' && !isEnded))
  // Only the phone that starts beeps.
  useCountdownSignals(canStart ? (findSignalledWave(testData.waves, currentTime)?.startedAt ?? null) : null)

  if (isEnded) return <MeasurementSummary testData={testData} isReadOnly={isReadOnly} />
  return (
    <section aria-label="טיימר" onPointerDownCapture={unlockAudio}>
      {!isReadOnly && (
        <TimerRolePicker
          testId={testData.test.id}
          role={role}
          onChange={setRole}
          isLocked={getActiveWaves(testData.waves).length > 0 || getLiveFinishes(testData.finishes).length > 0}
        />
      )}
      {isOtherPhoneTiming && !isReadOnly && role === 'both' && <TakeOverCard testData={testData} />}
      <RunningTimer
        testData={testData}
        currentTime={currentTime}
        countdownWave={countdownWave}
        isRunning={isRunning}
        canStart={canStart}
        canFinish={canFinish}
        finishesBeforeStart={role === 'finish'}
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
