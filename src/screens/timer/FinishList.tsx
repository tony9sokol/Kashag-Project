import { useState } from 'react'
import type { TestData } from '../../db/schema'
import { getLiveFinishes } from '../../db/timerSelectors'
import { FinishAssignment } from './FinishAssignment'
import { FinishRow } from './FinishRow'

const VISIBLE_FINISH_COUNT = 60

interface FinishListProps {
  testData: TestData
  isReadOnly: boolean
}

export function FinishList({ testData, isReadOnly }: FinishListProps) {
  const [openBib, setOpenBib] = useState<number | null>(null)
  const latestFinishes = getLiveFinishes(testData.finishes).slice(-VISIBLE_FINISH_COUNT).reverse()

  if (latestFinishes.length === 0) {
    return <div className="finish-list empty-message">כאן יופיעו הסיומים. אחר כך לוחצים על מספר ומשייכים לו שם.</div>
  }
  return (
    <ol className="finish-list" aria-label="סיומים">
      {latestFinishes.map((finish) => (
        <li key={finish.id}>
          <FinishRow
            testData={testData}
            finish={finish}
            isOpen={openBib === finish.bib}
            isReadOnly={isReadOnly}
            onToggle={() => setOpenBib(openBib === finish.bib ? null : finish.bib)}
          />
          {openBib === finish.bib && (
            <FinishAssignment testData={testData} bib={finish.bib} onDone={() => setOpenBib(null)} />
          )}
        </li>
      ))}
    </ol>
  )
}
