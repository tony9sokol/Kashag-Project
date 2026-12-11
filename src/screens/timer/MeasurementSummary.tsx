import { useState } from 'react'
import { Link } from 'react-router'
import { ConfirmButton } from '../../components/ConfirmButton'
import type { TestData } from '../../db/schema'
import { setShownToCadets } from '../../db/testsRepository'
import { startNewMeasurement } from '../../db/timerRepository'
import { isPublished } from '../../publish/publishedResults'
import { useResultsLink } from '../../publish/useResultsLink'
import { useCurrentTime } from '../../lib/useCurrentTime'
import { getActiveWaves, getLiveFinishes } from '../../db/timerSelectors'
import { FinishList } from './FinishList'

interface MeasurementSummaryProps {
  testData: TestData
  isReadOnly: boolean
}

export function MeasurementSummary({ testData, isReadOnly }: MeasurementSummaryProps) {
  const resultsLink = useResultsLink()
  const [isLater, setIsLater] = useState(false)
  const isShown = isPublished(testData.test, useCurrentTime(30_000))
  return (
    <section aria-label="טיימר">
      <div className="card measurement-summary" role="status">
        <b>המדידה הסתיימה</b>
        <span>
          {getLiveFinishes(testData.finishes).length} סיומים, {getActiveWaves(testData.waves).length} הזנקות
        </span>
      </div>
      {/* The one question the מדגית needs to answer once the run is over. */}
      {resultsLink && !isReadOnly && !isShown && !isLater && (
        <div className="card show-cadets-prompt">
          <b>להציג את התוצאות לצוערים עכשיו?</b>
          <span className="hint-text">הן יופיעו להם בבה״ד 360 ל-48 שעות. אפשר לכבות בכל רגע במסך התוצאות.</span>
          <div className="export-buttons">
            <button type="button" className="wide-button" onClick={() => void setShownToCadets(testData.test.id, true)}>
              להציג
            </button>
            <button type="button" className="wide-button secondary" onClick={() => setIsLater(true)}>
              אחר כך
            </button>
          </div>
        </div>
      )}
      {resultsLink && isShown && (
        <p className="hint-text shown-note">
          התוצאות מוצגות לצוערים. <Link to="../results">ניהול במסך התוצאות</Link>
        </p>
      )}
      {!isReadOnly && (
        <div className="control-row">
          <ConfirmButton
            label="מדידה חדשה"
            confirmationLabel="למחוק את הזמנים ולהתחיל מחדש?"
            onConfirm={() => void startNewMeasurement(testData.test.id)}
            isDanger
          />
        </div>
      )}
      <FinishList testData={testData} />
    </section>
  )
}
