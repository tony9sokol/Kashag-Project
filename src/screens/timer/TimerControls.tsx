import { ConfirmButton } from '../../components/ConfirmButton'
import type { TestData } from '../../db/schema'
import { endMeasurement, undoLastFinish } from '../../db/timerRepository'
import { getLiveFinishes } from '../../db/timerSelectors'

interface TimerControlsProps {
  testData: TestData
  isRunning: boolean
}

export function TimerControls({ testData, isRunning }: TimerControlsProps) {
  const liveFinishes = getLiveFinishes(testData.finishes)
  const lastFinish = liveFinishes[liveFinishes.length - 1]
  const testId = testData.test.id

  if (!isRunning) return null
  return (
    <div className="control-row">
      {lastFinish && (
        <ConfirmButton
          label="בטל אחרון"
          confirmationLabel={`לבטל את מספר ${lastFinish.bib}?`}
          onConfirm={() => void undoLastFinish(testId)}
        />
      )}
      <ConfirmButton
        label="סיום מדידה"
        confirmationLabel="לחץ שוב לסיום"
        onConfirm={() => void endMeasurement(testId)}
        isDanger
      />
    </div>
  )
}
