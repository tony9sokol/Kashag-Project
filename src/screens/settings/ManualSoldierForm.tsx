import { useRef, useState, type FormEvent } from 'react'
import { useToast } from '../../components/toast/toastContext'
import { addSoldierManually } from '../../db/rosterEditing'
import {
  BATTALIONS,
  ROLE_TYPES,
  type Battalion,
  type Gender,
  type LimitedFitnessLevel,
  type RoleType,
  type TestData,
} from '../../db/schema'
import { findTeam } from '../../import/validateRosterRows'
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

export function ManualSoldierForm({ testData }: { testData: TestData }) {
  const showToast = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState('')
  const [teamName, setTeamName] = useState('')
  const [newTeamCompany, setNewTeamCompany] = useState('')
  // No default: the score tables differ by gender, so each soldier's gender is chosen on purpose.
  const [gender, setGender] = useState<Gender | null>(null)
  const [isPraying, setIsPraying] = useState(false)
  const [limitedFitnessLevel, setLimitedFitnessLevel] = useState<LimitedFitnessLevel | null>(null)
  const [battalion, setBattalion] = useState<Battalion | null>(null)
  const [roleType, setRoleType] = useState<RoleType | null>(null)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)

  const existingTeam = findTeam(testData.teams, teamName)
  const company = existingTeam?.company ?? newTeamCompany

  if (!isOpen)
    return (
      <button type="button" className="wide-button secondary add-soldier-toggle" onClick={() => setIsOpen(true)}>
        + הוספת חיילים ידנית
      </button>
    )

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (gender === null) {
      setError('בוחרים בן או בת')
      return
    }
    setIsSaving(true)
    const result = await addSoldierManually(testData.test.id, {
      name,
      teamName,
      company,
      gender,
      isPraying,
      limitedFitnessLevel,
      battalion,
      roleType,
      notes,
    })
    setIsSaving(false)
    if (!result.soldier) {
      setError(result.error)
      return
    }
    setError(null)
    showToast(`${result.soldier.name} נוסף/ה לצוות ${teamName.trim()}`)
    // The team, company and battalion usually repeat for the next soldier; the name, gender,
    // role and marks do not.
    setName('')
    setGender(null)
    setRoleType(null)
    setNotes('')
    setIsPraying(false)
    setLimitedFitnessLevel(null)
    nameInputRef.current?.focus()
  }

  return (
    <form className="manual-soldier-form" aria-label="הוספת חייל" onSubmit={(event) => void handleSubmit(event)}>
      <div className="form-heading">
        <b>הוספת חייל</b>
        <button type="button" className="link-button" onClick={() => setIsOpen(false)}>
          סיום
        </button>
      </div>

      <label className="form-field">
        <span>שם מלא</span>
        <input
          ref={nameInputRef}
          value={name}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(event) => setName(event.target.value)}
        />
      </label>

      <div className="form-pair">
        <label className="form-field">
          <span>צוות</span>
          <input
            value={teamName}
            list="manual-team-names"
            inputMode="numeric"
            autoComplete="off"
            onChange={(event) => setTeamName(event.target.value)}
          />
          <datalist id="manual-team-names">
            {testData.teams.map((team) => (
              <option key={team.id} value={team.name} />
            ))}
          </datalist>
        </label>
        <label className="form-field">
          <span>פלוגה</span>
          <input
            value={company}
            list="manual-companies"
            autoComplete="off"
            disabled={existingTeam !== undefined}
            onChange={(event) => setNewTeamCompany(event.target.value)}
          />
          <datalist id="manual-companies">
            {listCompanies(testData.teams).map((companyName) => (
              <option key={companyName} value={companyName} />
            ))}
          </datalist>
        </label>
      </div>
      {teamName.trim() !== '' && (
        <p className="hint-text form-note">
          {existingTeam ? `צוות קיים בפלוגה ${existingTeam.company}` : 'צוות חדש: בוחרים פלוגה'}
        </p>
      )}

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
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        className="wide-button"
        disabled={isSaving || name.trim() === '' || teamName.trim() === '' || gender === null}
      >
        הוספה לרשימה
      </button>
    </form>
  )
}
