import { useState, type KeyboardEvent } from 'react'
import { formatSeconds } from '../../lib/timeFormatting'
import { parseCell, type CellKind } from './strengthCells'

interface ResultCellProps {
  kind: CellKind
  label: string
  value: number | null
  isDisabled: boolean
  inputRef: (input: HTMLInputElement | null) => void
  onSave: (value: number | null) => Promise<void>
  onSaved: () => void
}

// One typed result. Reps are a whole number; a time is typed as digits, the last two being
// seconds (53 is 0:53, 105 is 1:05), so the phone's number pad is enough.
export function ResultCell({ kind, label, value, isDisabled, inputRef, onSave, onSaved }: ResultCellProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const [isInvalid, setIsInvalid] = useState(false)
  const shown = draft ?? (value === null ? '' : kind === 'time' ? formatSeconds(value) : String(value))

  async function save(): Promise<boolean> {
    if (draft === null) return true
    const parsed = parseCell(kind, draft)
    if (parsed === 'invalid') {
      setIsInvalid(true)
      return false
    }
    setIsInvalid(false)
    if (parsed !== value) await onSave(parsed)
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
    <input
      ref={inputRef}
      className={`result-cell ${kind === 'time' ? 'is-time' : ''} ${isInvalid ? 'is-invalid' : ''}`.trim()}
      type="text"
      inputMode="numeric"
      enterKeyHint="next"
      autoComplete="off"
      aria-label={label}
      aria-invalid={isInvalid || undefined}
      placeholder={kind === 'time' ? 'ד:שש' : '–'}
      value={shown}
      disabled={isDisabled}
      onChange={(event) => setDraft(event.target.value.replace(/[^\d:]/g, '').slice(0, 5))}
      onKeyDown={handleKeyDown}
      onBlur={() => void save()}
      onFocus={(event) => event.target.select()}
    />
  )
}
