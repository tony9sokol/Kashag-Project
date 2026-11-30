import { TwoStepButton } from '../../../shared/TwoStepButton'
import type { Measurement } from '../measurement'
import { isRunning } from '../measurementSelectors'
import type { MeasurementActions } from '../useMeasurement'

interface MeasurementControlsProps {
  measurement: Measurement
  actions: MeasurementActions
}

export function MeasurementControls({ measurement, actions }: MeasurementControlsProps) {
  const finishCount = measurement.finishTimes.length

  if (measurement.hasEnded) {
    return (
      <div className="control-row">
        <TwoStepButton label="מדידה חדשה" confirmationLabel="לחץ שוב לאיפוס" onConfirm={actions.clearMeasurement} isDanger />
      </div>
    )
  }
  if (!isRunning(measurement)) return null
  return (
    <div className="control-row">
      {finishCount > 0 && (
        <TwoStepButton label="בטל אחרון" confirmationLabel={`לבטל את מספר ${finishCount}?`} onConfirm={actions.removeLastFinish} />
      )}
      <TwoStepButton label="סיום מדידה" confirmationLabel="לחץ שוב לסיום" onConfirm={actions.endMeasurement} isDanger />
    </div>
  )
}
