import { useState, type FormEvent } from 'react'
import { useToast } from '../../components/toast/toastContext'
import type { Test } from '../../db/schema'
import { updateMinimumRunSeconds } from '../../db/testsRepository'
import { formatSeconds, parseMinutesAndSeconds } from '../../lib/timeFormatting'

interface MinimumRunTimeFormProps {
  test: Test
  isReadOnly: boolean
}

export function MinimumRunTimeForm({ test, isReadOnly }: MinimumRunTimeFormProps) {
  const showToast = useToast()
  const [text, setText] = useState(() => formatSeconds(test.minRunSeconds))
  const parsedSeconds = parseMinutesAndSeconds(text)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (parsedSeconds === null) return
    await updateMinimumRunSeconds(test.id, parsedSeconds)
    showToast('זמן הריצה המינימלי נשמר')
  }

  return (
    <form className="card stacked-form" onSubmit={handleSubmit}>
      <label htmlFor="minimum-run-time">זמן ריצה מינימלי (מתחתיו התוצאה עוברת לבדיקה)</label>
      <div className="inline-form">
        <input
          id="minimum-run-time"
          inputMode="numeric"
          placeholder="זמן מינימלי"
          value={text}
          disabled={isReadOnly}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit" disabled={isReadOnly || parsedSeconds === null}>
          שמירה
        </button>
      </div>
      {parsedSeconds === null && <p className="field-error">כותבים דקות:שניות, למשל 8:00</p>}
    </form>
  )
}
