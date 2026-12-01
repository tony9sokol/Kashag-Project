import type { TestData } from '../../db/schema'
import { getLiveFinishes } from '../../db/timerSelectors'
import { describeFinishTime, findSoldierOfFinish } from '../finishTime'

const VISIBLE_FINISH_COUNT = 60

export function FinishList({ testData }: { testData: TestData }) {
  const latestFinishes = getLiveFinishes(testData.finishes).slice(-VISIBLE_FINISH_COUNT).reverse()

  if (latestFinishes.length === 0) {
    return <div className="finish-list empty-message">כאן יופיעו הסיומים. את השמות משייכים במסך "שמות".</div>
  }
  return (
    <ol className="finish-list" aria-label="סיומים">
      {latestFinishes.map((finish) => {
        const soldier = findSoldierOfFinish(testData, finish)
        return (
          <li key={finish.id} className="finish-row">
            <b>{finish.bib}</b>
            <span className="finish-name">{soldier?.name ?? ''}</span>
            <span className="finish-time">{describeFinishTime(testData, finish, soldier)}</span>
          </li>
        )
      })}
    </ol>
  )
}
