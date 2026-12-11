import { useState, type FormEvent } from 'react'
import { addQuickSoldier } from '../../db/rosterEditing'
import { BATTALIONS, ROLE_TYPES, type Battalion, type Gender, type RoleType, type TestData } from '../../db/schema'
import { assignBib } from '../../db/soldiersRepository'
import { getActiveWaves } from '../../db/timerSelectors'

interface QuickSoldierFormProps {
  testData: TestData
  bib: number
  initialName: string
  onAdded: (name: string) => void
  onCancel: () => void
}

// Adds a runner who is not on the list and gives them this finish number in one step.
// Only the gender is required, because the score tables differ by gender.
export function QuickSoldierForm({ testData, bib, initialName, onAdded, onCancel }: QuickSoldierFormProps) {
  const waves = getActiveWaves(testData.waves)
  const [name, setName] = useState(initialName.trim())
  const [gender, setGender] = useState<Gender | null>(null)
  // With one wave there is nothing to choose; with more, the runner's wave sets their time.
  const [startWaveId, setStartWaveId] = useState<string | null>(waves.length === 1 ? waves[0].id : null)
  const [battalion, setBattalion] = useState<Battalion | null>(null)
  const [roleType, setRoleType] = useState<RoleType | null>(null)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!gender || !startWaveId) return
    setIsSaving(true)
    const result = await addQuickSoldier(testData.test.id, { name, gender, startWaveId, battalion, roleType, notes })
    if (!result.soldier) {
      setIsSaving(false)
      setError(result.error)
      return
    }
    await assignBib(testData.test.id, result.soldier.id, bib)
    onAdded(result.soldier.name)
  }

  return (
    <form
      className="manual-soldier-form quick-soldier-form"
      aria-label={`חייל חדש למספר ${bib}`}
      onSubmit={(event) => void handleSubmit(event)}
    >
      <div className="form-heading">
        <b>חדש/ה במספר {bib}</b>
        <button type="button" className="link-button" onClick={onCancel}>
          ביטול
        </button>
      </div>

      <label className="form-field">
        <span>שם מלא</span>
        <input value={name} autoComplete="off" onChange={(event) => setName(event.target.value)} />
      </label>

      <ChoiceGroup
        label="מין"
        options={[
          { value: 'M', label: 'בן' },
          { value: 'F', label: 'בת' },
        ]}
        selectedValue={gender}
        onSelect={(value) => setGender(value as Gender)}
      />

      {waves.length > 1 && (
        <ChoiceGroup
          label="זינק/ה עם"
          options={waves.map((wave) => ({ value: wave.id, label: wave.label }))}
          selectedValue={startWaveId}
          onSelect={setStartWaveId}
        />
      )}

      <div className="form-pair">
        <label className="form-field">
          <span>גדוד (לא חובה)</span>
          <select
            value={battalion ?? ''}
            onChange={(event) => setBattalion((event.target.value || null) as Battalion | null)}
          >
            <option value="">ללא</option>
            {BATTALIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          <span>סוג תפקיד (לא חובה)</span>
          <select
            value={roleType ?? ''}
            onChange={(event) => setRoleType((event.target.value || null) as RoleType | null)}
          >
            <option value="">ללא</option>
            {ROLE_TYPES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="form-field">
        <span>הערות (לא חובה)</span>
        <textarea value={notes} rows={2} placeholder="למשל פקטור" onChange={(event) => setNotes(event.target.value)} />
      </label>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        className="wide-button"
        disabled={isSaving || name.trim().length < 2 || !gender || !startWaveId}
      >
        הוספה ומספר {bib}
      </button>
    </form>
  )
}

interface ChoiceGroupProps {
  label: string
  options: Array<{ value: string; label: string }>
  selectedValue: string | null
  onSelect: (value: string) => void
}

function ChoiceGroup({ label, options, selectedValue, onSelect }: ChoiceGroupProps) {
  return (
    <div className="form-field">
      <span>{label}</span>
      <div className="segmented-control" role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selectedValue === option.value}
            className={`segment ${selectedValue === option.value ? 'selected' : ''}`}
            onClick={() => onSelect(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
