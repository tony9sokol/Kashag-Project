import { useEffect, useState } from 'react'
import { usePendingChangeCount } from '../sync/syncStatus'

// Changes usually reach the server within a second, so they count as waiting only when some
// stayed on the phone for a while: no reception, or the server refused them.
const SHOW_AFTER_MILLISECONDS = 8000

export function useLatePendingCount(): number {
  const count = usePendingChangeCount()
  // The count that has been waiting long enough to show; a newer count starts its own wait.
  const [lateCount, setLateCount] = useState(0)
  useEffect(() => {
    if (count === 0) return
    const timeout = window.setTimeout(() => setLateCount(count), SHOW_AFTER_MILLISECONDS)
    return () => window.clearTimeout(timeout)
  }, [count])
  // A later, smaller count (some were sent) waits again; more changes keep it showing.
  return count === 0 || lateCount === 0 || lateCount > count ? 0 : count
}
