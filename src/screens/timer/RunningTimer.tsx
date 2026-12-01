import type { StartWave, TestData } from '../../db/schema'
import { cancelWave, recordFinish } from '../../db/timerRepository'
import { getNextBib } from '../../db/timerSelectors'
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
      <StartedWaveList waves={testData.waves} currentTime={currentTime} isReadOnly={isReadOnly} />
      <FinishButton
        isEnabled={isRunning && !isReadOnly}
        nextBib={getNextBib(testData.finishes)}
        onFinish={() => void recordFinish(testId)}
      />
      {!isReadOnly && <TimerControls testData={testData} isRunning={isRunning} />}
      <FinishList testData={testData} isReadOnly={isReadOnly} />
    </>
  )
}
