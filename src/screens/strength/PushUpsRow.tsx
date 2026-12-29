import { useState, type KeyboardEvent } from 'react'
import { setGender, setPraying, setPushUps, setPushUpsExempt } from '../../db/pushUpsRepository'
import type { Soldier, Test } from '../../db/schema'
import { parsePushUps, pushUpsScore, pushUpsStatus } from '../../scoring/pushUps'

interface PushUpsRowProps {
  test: Test
  soldier: Soldier
  isReadOnly: boolean
  inputRef: (input: HTMLInputElement | null) => void
  onSaved: () => void
}

const STATUS_LABELS = { passed: 'עבר', failed: 'מתחת לסף', exempt: 'פטור', missing: '' } as const

export function PushUpsRow({ test, soldier, isReadOnly, inputRef, onSaved }: PushUpsRowProps) {
  const saved = soldier.pushUps ?? null
  const [draft, setDraft] = useState<string | null>(null)
  const [isInvalid, setIsInvalid] = useState(false)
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
    <li className={`strength-row is-${status}`}>
      <div className="strength-who">
        <b>{soldier.name}</b>
        <span className="strength-status">
          {STATUS_LABELS[status]}
          {score !== null && ` · ציון ${score}`}
        </span>
        <div className="strength-details">
          <button
            type="button"
            disabled={isReadOnly}
            aria-label={`${soldier.name}: ${soldier.gender === 'F' ? 'בת, להחליף לבן' : 'בן, להחליף לבת'}`}
            onClick={() => void setGender(soldier.id, soldier.gender === 'F' ? 'M' : 'F')}
          >
            {soldier.gender === 'F' ? 'בת' : 'בן'} ⇄
          </button>
          <button
            type="button"
            disabled={isReadOnly}
            className={soldier.isPraying ? 'is-on' : undefined}
            aria-label={`${soldier.name}: מתפלל/ת`}
            aria-pressed={soldier.isPraying}
            onClick={() => void setPraying(soldier.id, !soldier.isPraying)}
          >
            {soldier.isPraying ? '✓ ' : ''}מתפלל/ת
          </button>
        </div>
      </div>
      {soldier.isPushUpsExempt ? (
        <button
          type="button"
          className="small-button"
          disabled={isReadOnly}
          onClick={() => void setPushUpsExempt(soldier.id, false)}
        >
          ביטול פטור
        </button>
      ) : (
        <div className="strength-entry">
          {!isReadOnly && saved === null && (
            <button type="button" className="strength-exempt" onClick={() => void setPushUpsExempt(soldier.id, true)}>
              פטור
            </button>
          )}
          <input
            ref={inputRef}
            className={isInvalid ? 'is-invalid' : undefined}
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
        </div>
      )}
    </li>
  )
}
