import { useSyncExternalStore } from 'react'
import { takeOverTimer } from '../../db/timerRepository'
import { getClockSync, subscribeClockSync } from '../../lib/sharedClock'
import { TIMER_ROLES, type TimerRole } from './timerRole'

interface TimerRolePickerProps {
  testId: string
  role: TimerRole
  onChange: (role: TimerRole) => void
}

const HINTS: Record<TimerRole, string> = {
  both: 'הטלפון הזה מזניק וגם רושם הגעות.',
  start: 'הטלפון הזה רק מזניק. את ההגעות רושם טלפון אחר, שבחר "רק עוצר".',
  finish: 'הטלפון הזה רק רושם הגעות, גם אם ההזנקה עוד לא הגיעה אליו. רק טלפון אחד עוצר בכל פעם.',
}

export function TimerRolePicker({ testId, role, onChange }: TimerRolePickerProps) {
  function choose(next: TimerRole) {
    // The finishing phone is the one that numbers the finishes.
    if (next === 'finish') void takeOverTimer(testId)
    onChange(next)
  }
  return (
    <div className="card timer-role">
      <div className="segmented-control" role="radiogroup" aria-label="תפקיד הטלפון">
        {TIMER_ROLES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={role === value}
            className={`segment ${role === value ? 'selected' : ''}`}
            onClick={() => choose(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="section-hint">{HINTS[role]}</p>
      <ClockStatus />
    </div>
  )
}

// Shows whether this phone's clock was lined up with the server, so two phones can check
// before a split run.
function ClockStatus() {
  const sync = useSyncExternalStore(subscribeClockSync, getClockSync)
  if (!sync) return <p className="section-hint">השעון עוד לא יושר. צריך קליטה פעם אחת לפני ההזנקה.</p>
  const seconds = (sync.offsetMilliseconds / 1000).toFixed(1)
  return (
    <p className="section-hint">
      השעון מיושר עם השרת (הפרש {seconds} שניות, דיוק {sync.accuracyMilliseconds} מ״ש).
    </p>
  )
}
