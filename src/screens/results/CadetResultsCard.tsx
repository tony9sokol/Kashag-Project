import { useState } from 'react'
import { useToast } from '../../components/toast/toastContext'
import type { Test } from '../../db/schema'
import { setShownToCadets } from '../../db/testsRepository'
import { formatShownUntil } from '../../publish/formatShownUntil'
import { isPublished } from '../../publish/publishedResults'
import { useCurrentTime } from '../../lib/useCurrentTime'

interface CadetResultsCardProps {
  test: Test
  link: string
  isReadOnly: boolean
}

export function CadetResultsCard({ test, link, isReadOnly }: CadetResultsCardProps) {
  const showToast = useToast()
  const currentTime = useCurrentTime(30_000)
  const isShown = isPublished(test, currentTime)
  const [isCopied, setIsCopied] = useState(false)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setIsCopied(true)
      window.setTimeout(() => setIsCopied(false), 2000)
    } catch {
      showToast('לא הצלחנו להעתיק. מסמנים את הקישור ומעתיקים ידנית.', 'error')
    }
  }

  return (
    <div className={`card cadet-results-card ${isShown ? 'is-shown' : ''}`.trim()}>
      <label className="switch-row cadet-switch">
        <span>
          <b>הצגה לצוערים</b>
          <span className="hint-text">
            {isShown ? `מוצג עד ${formatShownUntil(test.publishedUntil!)}` : 'הצוערים רואים "התוצאות לא מוצגות כרגע"'}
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
        מוצגים רק שם, צוות, זמן וציון, ל-48 שעות. זמנים שמחכים לבדיקה והערות לא מוצגים. הקישור זהה לכל המבחנים.
      </p>
      <div className="link-row">
        <input className="link-field" value={link} readOnly aria-label="קישור לצוערים" dir="ltr" />
        <button type="button" className="small-button" onClick={() => void copyLink()}>
          {isCopied ? 'הועתק ✓' : 'העתקה'}
        </button>
      </div>
    </div>
  )
}
