import { useState } from 'react'
import { Link } from 'react-router'
import { ConfirmButton } from '../../components/ConfirmButton'
import { Sheet } from '../../components/Sheet'
import type { TestData } from '../../db/schema'
import { setShownToCadets } from '../../db/testsRepository'
import { startNewMeasurement } from '../../db/timerRepository'
import { isPublished } from '../../publish/publishedResults'
import { useResultsLink } from '../../publish/useResultsLink'
import { useCurrentTime } from '../../lib/useCurrentTime'
import { getActiveWaves, getLiveFinishes } from '../../db/timerSelectors'
import { countUnnamedFinishes } from '../testProgress'
import { FinishList } from './FinishList'

interface MeasurementSummaryProps {
  testData: TestData
  isReadOnly: boolean
}

export function MeasurementSummary({ testData, isReadOnly }: MeasurementSummaryProps) {
  const resultsLink = useResultsLink()
  const [isLater, setIsLater] = useState(false)
  const isShown = isPublished(testData.test, useCurrentTime(30_000))
  const [isAskingNew, setIsAskingNew] = useState(false)
  const unnamedCount = countUnnamedFinishes(testData)
  const finishCount = getLiveFinishes(testData.finishes).length
  const waveCount = getActiveWaves(testData.waves).length
  return (
    <section className="screen" aria-label="טיימר">
      <div className="card card-stack" role="status">
        <div>
          <h2 className="screen-title">המדידה הסתיימה</h2>
          <p className="hint-text">
            {finishCount === 1 ? 'סיום אחד' : `${finishCount} סיומים`},{' '}
            {waveCount === 1 ? 'הזנקה אחת' : `${waveCount} הזנקות`}
            {unnamedCount > 0 && `, ${unnamedCount === 1 ? 'מספר אחד עוד בלי שם' : `${unnamedCount} עוד בלי שם`}`}
          </p>
        </div>
        <Link to={unnamedCount > 0 ? '../names' : '../results'} className="button primary">
          {unnamedCount > 0 ? 'לשיוך השמות' : 'לתוצאות'}
        </Link>
      </div>
      {/* The one question the מדגית needs to answer once the run is over. */}
      {resultsLink && !isReadOnly && !isShown && !isLater && (
        <div className="card card-stack">
          <div>
            <b>להציג את התוצאות לצוערים עכשיו?</b>
            <p className="hint-text">הן יופיעו להם בבה״ד 360 ל-48 שעות. אפשר לכבות בכל רגע במסך התוצאות.</p>
          </div>
          <div className="button-row">
            <button type="button" className="button" onClick={() => void setShownToCadets(testData.test.id, true)}>
              להציג
            </button>
            <button type="button" className="button plain" onClick={() => setIsLater(true)}>
              אחר כך
            </button>
          </div>
        </div>
      )}
      {resultsLink && isShown && (
        <p className="hint-text">
          התוצאות מוצגות לצוערים. <Link to="../results">ניהול במסך התוצאות</Link>
        </p>
      )}
      <FinishList testData={testData} />
      {!isReadOnly && (
        <button type="button" className="button danger" onClick={() => setIsAskingNew(true)}>
          מדידה חדשה
        </button>
      )}
      {isAskingNew && (
        <Sheet title="להתחיל מדידה חדשה?" closeLabel="ביטול" onClose={() => setIsAskingNew(false)}>
          <p>כל ההזנקות והזמנים של המבחן הזה יימחקו, והמספרים ינותקו מהשמות. רשימת החיילים ותוצאות הכוח נשארות.</p>
          <ConfirmButton
            label="מחיקת הזמנים והתחלה מחדש"
            confirmationLabel="לחיצה נוספת למחיקה"
            onConfirm={() => {
              setIsAskingNew(false)
              void startNewMeasurement(testData.test.id)
            }}
            isDanger
          />
        </Sheet>
      )}
    </section>
  )
}
