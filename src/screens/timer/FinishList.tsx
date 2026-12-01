import type { TestData } from '../../db/schema'
import { getFirstStartTime, getLiveFinishes } from '../../db/timerSelectors'
import { formatElapsedTime } from '../../lib/timeFormatting'

const VISIBLE_FINISH_COUNT = 60

export function FinishList({ testData }: { testData: TestData }) {
  const firstStartTime = getFirstStartTime(testData.waves) ?? 0
  const latestFinishes = getLiveFinishes(testData.finishes).slice(-VISIBLE_FINISH_COUNT).reverse()
  const namesByBib = new Map(testData.soldiers.map((soldier) => [soldier.bib, soldier.name]))

  if (latestFinishes.length === 0) {
    return <div className="finish-list empty-message">כאן יופיעו הסיומים, עם הזמן מההזנקה הראשונה</div>
  }
  return (
    <ol className="finish-list" aria-label="סיומים">
      {latestFinishes.map((finish) => (
        <li key={finish.id} className="finish-row">
          <b>{finish.bib}</b>
          <span className="hint-text">{namesByBib.get(finish.bib) ?? ''}</span>
          <span className="finish-time">{formatElapsedTime(finish.finishedAt - firstStartTime)}</span>
        </li>
      ))}
    </ol>
  )
}
