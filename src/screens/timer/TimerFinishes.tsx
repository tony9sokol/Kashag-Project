import { memo } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { Icon } from '../../components/Icon'
import type { TestData } from '../../db/schema'
import { undoLastFinish } from '../../db/timerRepository'
import { getLiveFinishes } from '../../db/timerSelectors'
import { FinishRowContent } from './FinishList'

interface TimerFinishesProps {
  testData: TestData
  canUndo: boolean
}

// Every finish so far, the newest on top. The clock above redraws several times a second, so
// a long list is drawn again only when the test itself changes.
export const TimerFinishes = memo(function TimerFinishes({ testData, canUndo }: TimerFinishesProps) {
  const finishes = getLiveFinishes(testData.finishes).reverse()
  if (finishes.length === 0)
    return <p className="hint-text timer-hint">כאן יופיעו הסיומים. את השמות משייכים במסך ״שמות״.</p>
  return (
    <ol className="row-list" aria-label="סיומים">
      {finishes.map((finish, index) => (
        <li key={finish.id} className="row latest-finish">
          <FinishRowContent testData={testData} finish={finish} />
          {canUndo && index === 0 && (
            // Remade for each new finish, so a first tap on one number never confirms another.
            <ConfirmButton
              className="button compact plain undo-button"
              label={
                <>
                  <Icon name="undo" size={18} />
                  ביטול
                </>
              }
              ariaLabel={`ביטול מספר ${finish.bib}`}
              confirmationLabel={`לבטל את מספר ${finish.bib}?`}
              onConfirm={() => void undoLastFinish(testData.test.id)}
            />
          )}
        </li>
      ))}
    </ol>
  )
})
