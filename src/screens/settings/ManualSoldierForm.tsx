import { useRef, useState, type FormEvent } from 'react'
import { FieldMessage } from '../../components/FieldMessage'
import { fieldClass, focusFirstInvalid } from '../../components/fieldErrors'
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

type Field = 'name' | 'team' | 'company' | 'gender'
const FIELD_ORDER: Field[] = ['name', 'team', 'company', 'gender']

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
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [isSaving, setIsSaving] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const clearError = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }))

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
    const found: Partial<Record<Field, string>> = {}
    if (name.trim().length < 2) found.name = 'חסר שם מלא'
    if (teamName.trim() === '') found.team = 'חסר צוות'
    else if (!existingTeam && company.trim() === '') found.company = 'צוות חדש: חסרה פלוגה'
    if (gender === null) found.gender = 'בוחרים בן או בת'
    if (Object.keys(found).length > 0) {
      showErrors(found)
      return
    }
    setIsSaving(true)
    const result = await addSoldierManually(testData.test.id, {
      name,
      teamName,
      company,
      gender: gender!,
      isPraying,
      limitedFitnessLevel,
      battalion,
      roleType,
      notes,
    })
    setIsSaving(false)
    if (!result.soldier) {
      showErrors({ [fieldOfError(result.error)]: result.error })
      return
    }
    setErrors({})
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

  function showErrors(found: Partial<Record<Field, string>>) {
    setErrors(found)
    requestAnimationFrame(() => focusFirstInvalid(FIELD_ORDER, found, formRef.current))
  }

  return (
    <form
      ref={formRef}
      className="manual-soldier-form"
      aria-label="הוספת חייל"
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
    >
      <div className="form-heading">
        <b>הוספת חייל</b>
        <button type="button" className="link-button" onClick={() => setIsOpen(false)}>
          סיום
        </button>
      </div>

      <label className={fieldClass('form-field', errors.name)} data-field="name">
        <span>שם מלא</span>
        <input
          ref={nameInputRef}
          aria-label="שם מלא"
          value={name}
          autoComplete="off"
          enterKeyHint="done"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? 'manual-name-error' : undefined}
          onChange={(event) => {
            setName(event.target.value)
            clearError('name')
          }}
        />
        <FieldMessage id="manual-name-error" message={errors.name} />
      </label>

      <div className="form-pair">
        <label className={fieldClass('form-field', errors.team)} data-field="team">
          <span>צוות</span>
          <input
            value={teamName}
            list="manual-team-names"
            aria-label="צוות"
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={errors.team ? true : undefined}
            onChange={(event) => {
              setTeamName(event.target.value)
              clearError('team')
              clearError('company')
            }}
          />
          <FieldMessage id="manual-team-error" message={errors.team} />
          <datalist id="manual-team-names">
            {testData.teams.map((team) => (
              <option key={team.id} value={team.name} />
            ))}
          </datalist>
        </label>
        <label className={fieldClass('form-field', errors.company)} data-field="company">
          <span>פלוגה</span>
          <input
            value={company}
            list="manual-companies"
            aria-label="פלוגה"
            autoComplete="off"
            disabled={existingTeam !== undefined}
            aria-invalid={errors.company ? true : undefined}
            onChange={(event) => {
              setNewTeamCompany(event.target.value)
              clearError('company')
            }}
          />
          <FieldMessage id="manual-company-error" message={errors.company} />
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

      <div className={fieldClass('form-field', errors.gender)} data-field="gender">
        <span>מין</span>
        <div
          className="segmented-control"
          role="radiogroup"
          aria-label="מין"
          aria-invalid={errors.gender ? true : undefined}
        >
          {GENDER_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={gender === option.value}
              className={`segment ${gender === option.value ? 'selected' : ''}`}
              onClick={() => {
                setGender(option.value)
                clearError('gender')
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
        <FieldMessage id="manual-gender-error" message={errors.gender} />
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

      <button type="submit" className="wide-button" disabled={isSaving}>
        הוספה לרשימה
      </button>
    </form>
  )
}

// Which field an error from saving belongs to, so it is shown next to that field.
function fieldOfError(message: string): Field {
  if (message.includes('פלוגה')) return 'company'
  if (message === 'חסר צוות') return 'team'
  return 'name'
}
