import type { Measurement } from '../measurement'
import { getStartedGroupCount } from '../measurementSelectors'

interface MeasurementSummaryProps {
  measurement: Measurement
}

export function MeasurementSummary({ measurement }: MeasurementSummaryProps) {
  return (
    <div className="card measurement-summary" role="status">
      <b>המדידה הסתיימה</b>
      <span>
        {measurement.finishTimes.length} סיומים, {getStartedGroupCount(measurement)} הזנקות
      </span>
    </div>
  )
}
