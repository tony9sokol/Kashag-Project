import { ConfirmButton } from '../../components/ConfirmButton'
import { Icon } from '../../components/Icon'
import type { TestData } from '../../db/schema'
import { undoLastFinish } from '../../db/timerRepository'
import { getLiveFinishes } from '../../db/timerSelectors'
import { FinishRowContent } from './FinishList'

const VISIBLE_FINISH_COUNT = 3

// The last finishes, enough to see that the tap was recorded. The whole list is on the names
// screen.
export function LatestFinishes({ testData, canUndo }: { testData: TestData; canUndo: boolean }) {
  const latestFinishes = getLiveFinishes(testData.finishes).slice(-VISIBLE_FINISH_COUNT).reverse()
  if (latestFinishes.length === 0)
    return <p className="hint-text timer-hint">כאן יופיעו הסיומים. את השמות משייכים במסך ״שמות״.</p>
  return (
    <ol className="row-list" aria-label="סיומים">
      {latestFinishes.map((finish, index) => (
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
}
