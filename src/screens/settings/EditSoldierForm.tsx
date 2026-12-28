import { useState, type FormEvent } from 'react'
import { TestLevelField } from '../../components/TestLevelField'
import { updateSoldier } from '../../db/rosterEditing'
import {
  BATTALIONS,
  type Battalion,
  type Gender,
  type LimitedFitnessLevel,
  type Soldier,
  type Team,
  type TestLevel,
} from '../../db/schema'
import { allowedTestLevel, testLevelOf } from '../../db/soldierValidation'
import { listCompanies } from '../teamGrouping'

const GENDER_OPTIONS: Array<{ value: Gender; label: string }> = [
  { value: 'M', label: 'בן' },
  { value: 'F', label: 'בת' },
]

const LIMITED_FITNESS_OPTIONS: Array<{ value: LimitedFitnessLevel | null; label: string }> = [
  { value: null, label: 'ללא' },
  { value: 1, label: 'כ"מ 1' },
  { value: 2, label: 'כ"מ 2' },
]

interface EditSoldierFormProps {
  soldier: Soldier
  teams: Team[]
  onClose: () => void
}

// Fixing a soldier's details after the list is in: name, team, company, gender and the rest.
// Their finish number and results stay.
export function EditSoldierForm({ soldier, teams, onClose }: EditSoldierFormProps) {
  const team = teams.find((each) => each.id === soldier.teamId)
  const [name, setName] = useState(soldier.name)
  const [teamName, setTeamName] = useState(team?.name ?? '')
  const [company, setCompany] = useState(team?.company ?? '')
  const [gender, setGender] = useState<Gender>(soldier.gender)
  const [limitedFitnessLevel, setLimitedFitnessLevel] = useState(soldier.limitedFitnessLevel)
  const [battalion, setBattalion] = useState<Battalion | null>(soldier.battalion ?? team?.battalion ?? null)
  const [testLevel, setTestLevel] = useState<TestLevel | null>(testLevelOf(soldier))
  const [isPraying, setIsPraying] = useState(soldier.isPraying)
  const [notes, setNotes] = useState(soldier.notes ?? '')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setIsSaving(true)
    const result = await updateSoldier(soldier.id, {
      name,
      teamName,
      company,
      gender,
      isPraying,
      limitedFitnessLevel,
      battalion,
      testLevel: allowedTestLevel(battalion, gender, testLevel),
      notes,
    })
    setIsSaving(false)
    if (result.error) setError(result.error)
    else onClose()
  }

  return (
    <form
      className="manual-soldier-form edit-soldier-form"
      aria-label={`עריכת ${soldier.name}`}
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
    >
      <div className="form-heading">
        <b>עריכת {soldier.name}</b>
        <button type="button" className="small-button" onClick={onClose}>
          ביטול
        </button>
      </div>
      <label className="form-field">
        <span>שם מלא</span>
        <input aria-label="שם מלא" value={name} autoComplete="off" onChange={(event) => setName(event.target.value)} />
      </label>
      <div className="form-pair">
        <label className="form-field">
          <span>צוות</span>
          <input
            aria-label="צוות"
            value={teamName}
            inputMode="numeric"
            autoComplete="off"
            onChange={(event) => setTeamName(event.target.value)}
          />
        </label>
        <label className="form-field">
          <span>פלוגה</span>
          <input
            aria-label="פלוגה"
            value={company}
            list={`edit-companies-${soldier.id}`}
            autoComplete="off"
            onChange={(event) => setCompany(event.target.value)}
          />
          <datalist id={`edit-companies-${soldier.id}`}>
            {listCompanies(teams).map((each) => (
              <option key={each} value={each} />
            ))}
          </datalist>
        </label>
      </div>
      <div className="form-field">
        <span>מין</span>
        <div className="segmented-control" role="radiogroup" aria-label="מין">
          {GENDER_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={gender === option.value}
              className={`segment ${gender === option.value ? 'selected' : ''}`}
              onClick={() => setGender(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className="form-field">
        <span>כושר מוגבל</span>
        <div className="segmented-control" role="radiogroup" aria-label="כושר מוגבל">
          {LIMITED_FITNESS_OPTIONS.map((option) => (
            <button
              key={option.label}
              type="button"
              role="radio"
              aria-checked={limitedFitnessLevel === option.value}
              className={`segment ${limitedFitnessLevel === option.value ? 'selected' : ''}`}
              onClick={() => setLimitedFitnessLevel(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className="form-pair">
        <label className="form-field">
          <span>גדוד</span>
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
        <TestLevelField battalion={battalion} gender={gender} value={testLevel} onChange={setTestLevel} />
      </div>
      <label className="form-field">
        <span>הערות</span>
        <textarea value={notes} rows={2} onChange={(event) => setNotes(event.target.value)} />
      </label>
      <label className="switch-row">
        <span>מתפלל/ת</span>
        <input
          type="checkbox"
          role="switch"
          checked={isPraying}
          onChange={(event) => setIsPraying(event.target.checked)}
        />
      </label>
      {error && (
        <p className="field-message" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="wide-button" disabled={isSaving}>
        שמירה
      </button>
    </form>
  )
}
