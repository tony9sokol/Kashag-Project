import type { Finish, TestData } from '../../db/schema'
import { getLiveFinishes } from '../../db/timerSelectors'
import { describeFinishTime, findSoldierOfFinish } from '../finishTime'

export function FinishList({ testData }: { testData: TestData }) {
  const finishes = getLiveFinishes(testData.finishes)
  if (finishes.length === 0) return null
  return (
    <ol className="row-list" aria-label="סיומים">
      {finishes.map((finish) => (
        <li key={finish.id} className="row compact-row">
          <FinishRowContent testData={testData} finish={finish} />
        </li>
      ))}
    </ol>
  )
}

export function FinishRowContent({ testData, finish }: { testData: TestData; finish: Finish }) {
  const soldier = findSoldierOfFinish(testData, finish)
  return (
    <>
      <b className="bib-number">{finish.bib}</b>
      <span className={soldier ? 'row-text' : 'row-text is-unnamed'}>{soldier?.name ?? 'בלי שם'}</span>
      <span className="row-time number">{describeFinishTime(testData, finish, soldier)}</span>
    </>
  )
}
