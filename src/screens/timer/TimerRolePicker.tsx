import { useState, useSyncExternalStore } from 'react'
import { getClockSync, subscribeClockSync } from '../../lib/sharedClock'
import { useTemporaryArming } from '../../lib/useTemporaryArming'
import { isFirebaseConfigured } from '../../sync/firebaseConfig'
import { TIMER_ROLES, type TimerRole } from './timerRole'

interface TimerRolePickerProps {
  role: TimerRole
  onChange: (role: TimerRole) => void
  // Once the run has begun the role is locked, so nobody changes it by mistake mid-run;
  // it can still be unlocked on purpose, for a phone that got stuck.
  isLocked: boolean
}

const HINTS: Record<TimerRole, string> = {
  both: 'הטלפון הזה מזניק וגם רושם הגעות.',
  start: 'הטלפון הזה רק מזניק. את ההגעות רושם טלפון אחר, שבחר "רק עוצר".',
  finish: 'הטלפון הזה רק רושם הגעות, גם אם ההזנקה עוד לא הגיעה אליו. רק טלפון אחד עוצר בכל פעם.',
}

export function TimerRolePicker({ role, onChange, isLocked }: TimerRolePickerProps) {
  const [isUnlocked, setIsUnlocked] = useState(false)
  const { armedValue, arm, disarm } = useTemporaryArming<true>()
  function choose(next: TimerRole) {
    onChange(next)
    setIsUnlocked(false)
  }
  if (isLocked && !isUnlocked) {
    const label = TIMER_ROLES.find(({ value }) => value === role)?.label
    return (
      <div className="timer-role is-locked">
        <span className="hint-text">
          הטלפון הזה: <b>{label}</b>
        </span>
        <button
          type="button"
          className={`button compact plain ${armedValue ? 'armed' : ''}`.trim()}
          onClick={() => {
            if (!armedValue) return arm(true)
            disarm()
            setIsUnlocked(true)
          }}
        >
          {armedValue ? 'לחיצה נוספת לשינוי באמצע הריצה' : 'שינוי'}
        </button>
      </div>
    )
  }
  return (
    <div className="timer-role">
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
      <p className="hint-text">{HINTS[role]}</p>
      <ClockStatus />
    </div>
  )
}

// Shows whether this phone's clock was lined up with the server, so two phones can check
// before a split run.
function ClockStatus() {
  const sync = useSyncExternalStore(subscribeClockSync, getClockSync)
  // Without the team login there is no server and no second phone to line up with.
  if (!isFirebaseConfigured()) return null
  if (!sync) return <p className="hint-text is-waiting">השעון עוד לא יושר. צריך קליטה פעם אחת לפני ההזנקה.</p>
  const seconds = (sync.offsetMilliseconds / 1000).toFixed(1)
  return (
    <p className="hint-text">
      השעון מיושר עם השרת (הפרש {seconds} שניות, דיוק {sync.accuracyMilliseconds} מ״ש).
    </p>
  )
}
