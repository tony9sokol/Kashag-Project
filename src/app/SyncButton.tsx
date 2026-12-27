import { useState } from 'react'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import { usePendingChangeCount, useSyncStatus } from '../sync/syncStatus'
import { useLatePendingCount } from './useLatePendingCount'

// The state of sending to the team, small in the header; a tap explains it. Without a team
// login nothing is sent, so there is nothing to show.
export function SyncButton() {
  const status = useSyncStatus()
  const pendingCount = usePendingChangeCount()
  const lateCount = useLatePendingCount()
  const [isOpen, setIsOpen] = useState(false)
  if (status === 'local') return null

  const isAllSent = status === 'ready' && pendingCount === 0
  const summary = isAllSent ? 'הכול נשלח לצוות' : pendingCount > 0 ? 'יש שינויים שממתינים לשליחה' : 'מתחברים לצוות'
  return (
    <>
      <button
        type="button"
        className={`icon-button ${lateCount > 0 ? 'is-waiting' : ''}`.trim()}
        aria-label={summary}
        onClick={() => setIsOpen(true)}
      >
        <Icon name={isAllSent ? 'cloudDone' : 'cloud'} />
        {lateCount > 0 && <span className="count-badge">{lateCount}</span>}
      </button>
      {isOpen && (
        <Sheet title={summary} onClose={() => setIsOpen(false)}>
          <p className="hint-text">
            כל מה שרושמים נשמר קודם בטלפון הזה, גם בלי קליטה, ונשלח לשאר הטלפונים כשיש אינטרנט.
            {pendingCount > 0 && ` עכשיו ממתינים: ${pendingCount}.`}
          </p>
        </Sheet>
      )}
    </>
  )
}
