import { ConfirmButton } from '../../components/ConfirmButton'
import type { TestData } from '../../db/schema'
import { startNewMeasurement } from '../../db/timerRepository'
import { getActiveWaves, getLiveFinishes } from '../../db/timerSelectors'
import { FinishList } from './FinishList'

interface MeasurementSummaryProps {
  testData: TestData
  isReadOnly: boolean
}

export function MeasurementSummary({ testData, isReadOnly }: MeasurementSummaryProps) {
  return (
    <section aria-label="טיימר">
      <div className="card measurement-summary" role="status">
        <b>המדידה הסתיימה</b>
        <span>
          {getLiveFinishes(testData.finishes).length} סיומים, {getActiveWaves(testData.waves).length} הזנקות
        </span>
      </div>
      {!isReadOnly && (
        <div className="control-row">
          <ConfirmButton
            label="מדידה חדשה"
            confirmationLabel="למחוק את הזמנים ולהתחיל מחדש?"
            onConfirm={() => void startNewMeasurement(testData.test.id)}
            isDanger
          />
        </div>
      )}
      <FinishList testData={testData} isReadOnly={isReadOnly} />
    </section>
  )
}
