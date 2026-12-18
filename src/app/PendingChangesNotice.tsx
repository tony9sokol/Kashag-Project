import { useEffect, useState } from 'react'
import { usePendingChangeCount } from '../sync/syncStatus'

// Changes usually reach the server within a second, so this shows only when some stayed on
// the phone for a while: no reception, or the server refused them.
const SHOW_AFTER_MILLISECONDS = 8000

export function PendingChangesNotice() {
  const count = usePendingChangeCount()
  // The count that has been waiting long enough to show; a newer count starts its own wait.
  const [lateCount, setLateCount] = useState(0)
  useEffect(() => {
    if (count === 0) return
    const timeout = window.setTimeout(() => setLateCount(count), SHOW_AFTER_MILLISECONDS)
    return () => window.clearTimeout(timeout)
  }, [count])
  // A later, smaller count (some were sent) waits again; more changes keep it showing.
  if (count === 0 || lateCount === 0 || lateCount > count) return null
  return (
    <p className="pending-notice" role="status">
      {count === 1 ? 'שינוי אחד שמור בטלפון וממתין לשליחה' : `${count} שינויים שמורים בטלפון וממתינים לשליחה`}
    </p>
  )
}
