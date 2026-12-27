import { useState } from 'react'
import type { Test } from '../../db/schema'
import { setShownToCadets } from '../../db/testsRepository'
import { formatShownUntil } from '../../publish/formatShownUntil'
import { isPublished } from '../../publish/publishedResults'
import { useCurrentTime } from '../../lib/useCurrentTime'

interface CadetResultsCardProps {
  test: Test
  isReadOnly: boolean
  // The team's cadets link: the same for every test of the team.
  link: string
}

// The cadets reach the results from a button on בה״ד 360. The team decides whether this test
// is shown, and can copy the link to open it or pass it on.
export function CadetResultsCard({ test, isReadOnly, link }: CadetResultsCardProps) {
  const currentTime = useCurrentTime(30_000)
  const isShown = isPublished(test, currentTime)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }

  return (
    <div className="card-stack">
      <label className="switch-row">
        <span>
          <b>{isShown ? 'התוצאות מוצגות' : 'התוצאות לא מוצגות'}</b>
          <span className="hint-text switch-detail">
            {isShown ? `בבה״ד 360 עד ${formatShownUntil(test.publishedUntil!)}` : 'הדלקה מציגה אותן ל-48 שעות'}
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
      <p className="hint-text">
        כל צוער/ת רואה רק את התוצאה של עצמו/ה, לפי שם מלא. זמנים שמחכים לבדיקה והערות לא מוצגים.
      </p>
      <button type="button" className="button" onClick={() => void copyLink()}>
        {copyState === 'copied' ? '✓ הקישור הועתק' : 'העתקת הקישור לצוערים'}
      </button>
      {copyState === 'failed' && (
        <p className="hint-text cadet-link-text" dir="ltr">
          {link}
        </p>
      )}
      <p className="hint-text">אותו קישור לכל המבחנים של הצוות. כשאין מבחן מוצג, הוא מראה שאין כרגע תוצאות.</p>
    </div>
  )
}
