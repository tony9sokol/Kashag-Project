import { useState, type KeyboardEvent } from 'react'
import { Icon } from '../../components/Icon'
import { SoldierDetailButtons } from '../../components/SoldierDetailButtons'
import { Sheet } from '../../components/Sheet'
import { StatusTag } from '../../components/StatusTag'
import { setPushUps, setPushUpsExempt } from '../../db/pushUpsRepository'
import type { Soldier, Test } from '../../db/schema'
import { isExemptFromPushUps, parsePushUps, pushUpsScore, pushUpsStatus } from '../../scoring/pushUps'

interface PushUpsRowProps {
  test: Test
  soldier: Soldier
  // Which team, when the list shows more than one.
  teamLabel: string | null
  isReadOnly: boolean
  inputRef: (input: HTMLInputElement | null) => void
  onSaved: () => void
}

export function PushUpsRow({ test, soldier, teamLabel, isReadOnly, inputRef, onSaved }: PushUpsRowProps) {
  const saved = soldier.pushUps ?? null
  const [draft, setDraft] = useState<string | null>(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isInvalid, setIsInvalid] = useState(false)
  // כ"מ 0 only runs and כ"מ 3 is not tested, so there is no exemption to turn on or off.
  const isExemptByLevel = soldier.limitedFitnessLevel === 0 || soldier.limitedFitnessLevel === 3
  const status = pushUpsStatus(test, soldier)
  const score = pushUpsScore(test, soldier)
  const shownText = draft ?? (saved === null ? '' : String(saved))

  async function save(): Promise<boolean> {
    if (draft === null) return true
    const parsed = parsePushUps(draft)
    if (parsed === 'invalid') {
      setIsInvalid(true)
      return false
    }
    setIsInvalid(false)
    if (parsed !== saved) await setPushUps(soldier.id, parsed)
    setDraft(null)
    return true
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    void save().then((isSaved) => {
      if (isSaved) onSaved()
    })
  }

  return (
    <li className="strength-row">
      <div className="row-text">
        <b className="row-title">{soldier.name}</b>
        <span className="strength-status">
          {(status === 'passed' || status === 'failed') && (
            <StatusTag tone={status === 'passed' ? 'pass' : 'fail'} label={status === 'passed' ? 'עבר' : 'לא עבר'} />
          )}
          <span className="detail-text">
            {[score === null ? null : `ציון ${score}`, teamLabel].filter(Boolean).join(' · ')}
          </span>
        </span>
        <SoldierDetailButtons soldier={soldier} isReadOnly={isReadOnly} />
      </div>
      {isExemptFromPushUps(soldier) ? (
        <span className="exempt-box">פטור</span>
      ) : (
        <input
          ref={inputRef}
          className={`result-cell ${isInvalid ? 'is-invalid' : ''}`.trim()}
          type="text"
          inputMode="numeric"
          enterKeyHint="next"
          autoComplete="off"
          aria-label={`שכיבות סמיכה של ${soldier.name}`}
          aria-invalid={isInvalid || undefined}
          placeholder="–"
          value={shownText}
          disabled={isReadOnly}
          onChange={(event) => setDraft(event.target.value.replace(/\D/g, '').slice(0, 3))}
          onKeyDown={handleKeyDown}
          onBlur={() => void save()}
          onFocus={(event) => event.target.select()}
        />
      )}
      {!isReadOnly && (
        <button
          type="button"
          className="icon-button"
          aria-label={`אפשרויות של ${soldier.name}`}
          onClick={() => setIsMenuOpen(true)}
        >
          <Icon name="more" />
        </button>
      )}
      {isMenuOpen && (
        <Sheet title={soldier.name} onClose={() => setIsMenuOpen(false)}>
          <p className="hint-text">{describeExemption(soldier, saved)}</p>
          {!isExemptByLevel && (
            <button
              type="button"
              className="button"
              // As before, a count that was typed is cleared by hand first, never by this button.
              disabled={saved !== null}
              onClick={() => {
                setIsMenuOpen(false)
                void setPushUpsExempt(soldier.id, !soldier.isPushUpsExempt)
              }}
            >
              {soldier.isPushUpsExempt ? 'ביטול פטור' : 'פטור משכיבות סמיכה'}
            </button>
          )}
        </Sheet>
      )}
    </li>
  )
}

function describeExemption(soldier: Soldier, saved: number | null): string {
  if (soldier.limitedFitnessLevel === 0) return 'בכ״מ 0 רק רצים, בלי שכיבות סמיכה. הציון הסופי הוא ציון הריצה.'
  if (soldier.limitedFitnessLevel === 3) return 'בכ״מ 3 לא נבחנים, לא בריצה ולא בשכיבות סמיכה.'
  if (soldier.isPushUpsExempt) return 'יש פטור משכיבות סמיכה. ביטול הפטור מחזיר את התיבה להזנה.'
  if (saved !== null) return `כבר הוזנו ${saved} שכיבות. כדי לסמן פטור, מוחקים קודם את המספר.`
  if (soldier.limitedFitnessLevel === 2) return 'בכ״מ 2 אין ריצה, ולכן פטור משכיבות הוא פטור מכל המבחן.'
  return 'עם פטור, הציון הסופי הוא ציון הריצה בלבד.'
}
