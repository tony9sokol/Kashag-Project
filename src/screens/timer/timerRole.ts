import { useState } from 'react'
import { readStoredValue, writeStoredValue } from '../../lib/storage'

// What this phone does in a test's run: both (start the waves and record the finishes, the
// usual one-phone way), or only one of them when two phones split the work.
export type TimerRole = 'both' | 'start' | 'finish'

export const TIMER_ROLES: Array<{ value: TimerRole; label: string }> = [
  { value: 'both', label: 'מזניק ועוצר' },
  { value: 'start', label: 'רק מזניק' },
  { value: 'finish', label: 'רק עוצר' },
]

const storageKey = (testId: string) => `kashag.timerRole.${testId}`
// The role this phone took last. A new test starts with it, so a phone that only starts
// does not go back to starting and finishing (and take the timer from the finish phone).
const LAST_ROLE_KEY = 'kashag.timerRole.last'

function asRole(stored: unknown): TimerRole | null {
  return stored === 'both' || stored === 'start' || stored === 'finish' ? stored : null
}

export function readTimerRole(testId: string): TimerRole {
  return asRole(readStoredValue(storageKey(testId))) ?? asRole(readStoredValue(LAST_ROLE_KEY)) ?? 'both'
}

export function useTimerRole(testId: string): [TimerRole, (role: TimerRole) => void] {
  const [role, setRole] = useState(() => readTimerRole(testId))
  return [
    role,
    (next) => {
      writeStoredValue(storageKey(testId), next)
      writeStoredValue(LAST_ROLE_KEY, next)
      setRole(next)
    },
  ]
}
