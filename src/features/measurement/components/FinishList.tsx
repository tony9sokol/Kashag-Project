import { formatElapsedTime } from '../../../shared/timeFormatting'
import type { Measurement } from '../measurement'
import { getFirstStartTime } from '../measurementSelectors'

const VISIBLE_FINISH_COUNT = 60

interface FinishListProps {
  measurement: Measurement
}

export function FinishList({ measurement }: FinishListProps) {
  const firstStartTime = getFirstStartTime(measurement) ?? 0
  const visibleFinishes = selectLatestFinishes(measurement.finishTimes)

  if (visibleFinishes.length === 0) {
    return <div className="finish-list empty-message">כאן יופיעו הסיומים, עם הזמן מההזנקה הראשונה</div>
  }
  return (
    <ol className="finish-list" aria-label="סיומים">
      {visibleFinishes.map(({ finishNumber, finishTime }) => (
        <li key={finishNumber} className="finish-row">
          <b>{finishNumber}</b>
          <span className="finish-time">{formatElapsedTime(finishTime - firstStartTime)}</span>
        </li>
      ))}
    </ol>
  )
}

function selectLatestFinishes(finishTimes: number[]) {
  return finishTimes
    .map((finishTime, index) => ({ finishNumber: index + 1, finishTime }))
    .slice(-VISIBLE_FINISH_COUNT)
    .reverse()
}
