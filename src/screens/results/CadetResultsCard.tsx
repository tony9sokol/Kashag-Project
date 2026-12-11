import type { Test } from '../../db/schema'
import { setShownToCadets } from '../../db/testsRepository'
import { formatShownUntil } from '../../publish/formatShownUntil'
import { isPublished } from '../../publish/publishedResults'
import { useCurrentTime } from '../../lib/useCurrentTime'

interface CadetResultsCardProps {
  test: Test
  isReadOnly: boolean
}

// The cadets reach the results from a button on בה״ד 360, so the link itself is not shown
// in the app: the team only decides whether this test is shown.
export function CadetResultsCard({ test, isReadOnly }: CadetResultsCardProps) {
  const currentTime = useCurrentTime(30_000)
  const isShown = isPublished(test, currentTime)

  return (
    <div className={`card cadet-results-card ${isShown ? 'is-shown' : ''}`.trim()}>
      <label className="switch-row cadet-switch">
        <span>
          <b>הצגה לצוערים</b>
          <span className="hint-text">
            {isShown ? `מוצג בבה״ד 360 עד ${formatShownUntil(test.publishedUntil!)}` : 'לא מוצג לצוערים'}
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          aria-label="הצגה לצוערים"
          checked={isShown}
          disabled={isReadOnly}
          onChange={(event) => void setShownToCadets(test.id, event.target.checked)}
        />
      </label>
      <p className="hint-text">מוצגים רק שם, צוות, זמן וציון, ל-48 שעות. זמנים שמחכים לבדיקה והערות לא מוצגים.</p>
    </div>
  )
}
