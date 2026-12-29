import { useState, useSyncExternalStore } from 'react'
import { takeOverTimer } from '../../db/timerRepository'
import { getClockSync, subscribeClockSync } from '../../lib/sharedClock'
import { useTemporaryArming } from '../../lib/useTemporaryArming'
import { TIMER_ROLES, type TimerRole } from './timerRole'

interface TimerRolePickerProps {
  testId: string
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

export function TimerRolePicker({ testId, role, onChange, isLocked }: TimerRolePickerProps) {
  const [isUnlocked, setIsUnlocked] = useState(false)
  const { armedValue, arm, disarm } = useTemporaryArming<true>()
  function choose(next: TimerRole) {
    // The finishing phone is the one that numbers the finishes.
    if (next === 'finish') void takeOverTimer(testId)
    onChange(next)
    setIsUnlocked(false)
  }
  if (isLocked && !isUnlocked) {
    const label = TIMER_ROLES.find(({ value }) => value === role)?.label
    return (
      <div className="card timer-role locked">
        <p className="section-hint">
          הטלפון הזה: <b>{label}</b>. התפקיד נעול עד סיום המדידה.{' '}
          <button
            type="button"
            className="text-button"
            onClick={() => {
              if (!armedValue) return arm(true)
              disarm()
              setIsUnlocked(true)
            }}
          >
            {armedValue ? 'לחיצה נוספת לשינוי באמצע הריצה' : 'שינוי'}
          </button>
        </p>
        <ClockStatus />
      </div>
    )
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
