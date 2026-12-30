import { useTestContext } from '../../app/testContext'
import { getDeviceId } from '../../db/deviceId'
import type { StartWave } from '../../db/schema'
import { getActiveWaves, getCountdownWave, getLiveFinishes, getStartedWaves } from '../../db/timerSelectors'
import { unlockAudio } from '../../lib/deviceFeedback'
import { useScreenWakeLock } from '../../lib/useScreenWakeLock'
import { MeasurementSummary } from './MeasurementSummary'
import { RunningTimer } from './RunningTimer'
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
  // Every phone that finishes can finish, and every phone that starts can start: what a
  // phone does is its role, not which phone started first.
  const canStart = !isReadOnly && role !== 'finish'
  const canFinish = !isReadOnly && role !== 'start'
  const isOtherPhoneFinishing = getLiveFinishes(testData.finishes).some((finish) => finish.deviceId !== getDeviceId())
  useScreenWakeLock(isRunning || countdownWave !== null || (role === 'finish' && !isEnded))
  // Only the phone that starts beeps.
  useCountdownSignals(canStart ? (findSignalledWave(testData.waves, currentTime)?.startedAt ?? null) : null)

  if (isEnded) return <MeasurementSummary testData={testData} isReadOnly={isReadOnly} />
  return (
    <section aria-label="טיימר" onPointerDownCapture={unlockAudio}>
      {!isReadOnly && (
        <TimerRolePicker
          role={role}
          onChange={setRole}
          isLocked={getActiveWaves(testData.waves).length > 0 || getLiveFinishes(testData.finishes).length > 0}
        />
      )}
      {canFinish && isOtherPhoneFinishing && (
        <p className="section-hint">טלפון אחר גם רושם הגעות במדידה הזו. כדאי שרק טלפון אחד יעצור.</p>
      )}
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

function findSignalledWave(waves: StartWave[], currentTime: number): StartWave | null {
  return getActiveWaves(waves).find((wave) => wave.startedAt > currentTime - START_SIGNAL_GRACE_MILLISECONDS) ?? null
}
