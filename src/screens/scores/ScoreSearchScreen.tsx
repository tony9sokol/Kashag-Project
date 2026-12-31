import { useState } from 'react'
import { useTestContext } from '../../app/testContext'
import { EmptyState } from '../../components/EmptyState'
import { buildSoldierReports } from '../../scoring/soldierReports'
import { ScoreCard } from './ScoreCard'
import { findReportsByName } from './findReportsByName'

const MAXIMUM_SHOWN = 20

// Commanders look up one person at a time, from every company; there is no full list.
export function ScoreSearchScreen() {
  const { testData } = useTestContext()
  const [query, setQuery] = useState('')
  const found = findReportsByName(buildSoldierReports(testData), query)
  const shown = found.slice(0, MAXIMUM_SHOWN)

  return (
    <section aria-label="ציונים">
      <label className="form-field">
        <span>חיפוש לפי שם</span>
        <input
          type="search"
          value={query}
          autoComplete="off"
          placeholder="שם פרטי או משפחה"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      {query.trim().length < 2 ? (
        <p className="hint-text">מקלידים לפחות שתי אותיות. החיפוש הוא בכל הגדוד.</p>
      ) : shown.length === 0 ? (
        <EmptyState message="אין שם כזה במבחן הזה." />
      ) : (
        <>
          <ul className="plain-list" aria-label="תוצאות החיפוש">
            {shown.map((report) => (
              <ScoreCard key={report.soldier.id} report={report} />
            ))}
          </ul>
          {found.length > shown.length && (
            <p className="hint-text">
              מוצגים {shown.length} מתוך {found.length}. ממשיכים להקליד כדי לצמצם.
            </p>
          )}
        </>
      )}
    </section>
  )
}
