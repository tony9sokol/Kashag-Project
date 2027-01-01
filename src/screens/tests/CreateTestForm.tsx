import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { FieldMessage } from '../../components/FieldMessage'
import { fieldClass } from '../../components/fieldErrors'
import { createTest } from '../../db/testsRepository'

const MAXIMUM_NAME_LENGTH = 60

export function CreateTestForm() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [hasTried, setHasTried] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  // Shown from the first try on, and then kept up to date while typing.
  const problem = describeNameProblem(name.trim())
  const message = hasTried && problem ? problem : undefined

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setHasTried(true)
    if (problem || isSaving) return
    setIsSaving(true)
    try {
      const testId = await createTest({ name: name.trim(), kind: 'alon' })
      await navigate(`/tests/${testId}/settings`)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form className="form" noValidate onSubmit={(event) => void handleSubmit(event)}>
      <label className={fieldClass('form-field', message)}>
        <span>שם המבחן</span>
        <input
          aria-label="שם המבחן"
          autoFocus
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <FieldMessage id="new-test-name-error" message={message} />
      </label>
      <button type="submit" className="button primary" disabled={isSaving}>
        יצירה
      </button>
    </form>
  )
}

function describeNameProblem(name: string): string | null {
  if (name === '') return 'צריך לתת שם למבחן'
  return name.length > MAXIMUM_NAME_LENGTH ? 'שם ארוך מדי' : null
}
