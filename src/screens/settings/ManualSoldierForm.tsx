import { useRef, useState, type FormEvent } from 'react'
import { FieldMessage } from '../../components/FieldMessage'
import { MoreDetails } from '../../components/MoreDetails'
import { Sheet } from '../../components/Sheet'
import { TestLevelField } from '../../components/TestLevelField'
import { allowedTestLevel } from '../../db/soldierValidation'
import { fieldClass, focusFirstInvalid } from '../../components/fieldErrors'
import { addSoldierManually } from '../../db/rosterEditing'
import {
  BATTALIONS,
  type Battalion,
  type Gender,
  type LimitedFitnessLevel,
  type TestLevel,
  type TestData,
} from '../../db/schema'
import { findOnlyTeamNamed, findTeam } from '../../db/teamIdentity'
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

interface ManualSoldierFormProps {
  testData: TestData
  onClose: () => void
}

export function ManualSoldierForm({ testData, onClose }: ManualSoldierFormProps) {
  const [name, setName] = useState('')
  const [teamName, setTeamName] = useState('')
  const [typedCompany, setTypedCompany] = useState<string | null>(null)
  const [addedNames, setAddedNames] = useState<string[]>([])
  // No default: the score tables differ by gender, so each soldier's gender is chosen on purpose.
  const [gender, setGender] = useState<Gender | null>(null)
  const [isPraying, setIsPraying] = useState(false)
  const [limitedFitnessLevel, setLimitedFitnessLevel] = useState<LimitedFitnessLevel | null>(null)
  const [battalion, setBattalion] = useState<Battalion | null>(null)
  const [testLevel, setTestLevel] = useState<TestLevel | null>(null)
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [isSaving, setIsSaving] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const clearError = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }))

  // A team number that exists once suggests its company, which can still be changed: another
  // battalion or company can have a team with the same number.
  const suggestedTeam = teamName.trim() ? findOnlyTeamNamed(testData.teams, teamName, battalion) : undefined
  // ...and its battalion, when none was chosen.
  const teamBattalion = battalion ?? suggestedTeam?.battalion ?? null
  const company = typedCompany ?? suggestedTeam?.company ?? ''
  const existingTeam =
    teamName.trim() && company.trim()
      ? findTeam(testData.teams, { name: teamName, company, battalion: teamBattalion })
      : undefined

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const found: Partial<Record<Field, string>> = {}
    if (name.trim().length < 2) found.name = 'חסר שם מלא'
    if (teamName.trim() === '') found.team = 'חסר צוות'
    if (company.trim() === '') found.company = 'חסרה פלוגה'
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
      battalion: teamBattalion,
      testLevel: allowedTestLevel(teamBattalion, gender!, testLevel),
      notes,
    })
    setIsSaving(false)
    if (!result.soldier) {
      showErrors({ [fieldOfError(result.error)]: result.error })
      return
    }
    setErrors({})
    setAddedNames((current) => [...current, result.soldier.name])
    // The team, company and battalion usually repeat for the next soldier; the name, gender,
    // role and marks do not.
    setName('')
    setGender(null)
    setTestLevel(null)
    setNotes('')
    setIsPraying(false)
    setLimitedFitnessLevel(null)
    nameInputRef.current?.focus()
  }

  // What was filled in there, so a battalion kept for the next soldier is not forgotten.
  function describeExtras(): string {
    const filled = [
      limitedFitnessLevel === null ? null : `כ"מ ${limitedFitnessLevel}`,
      teamBattalion ? `גדוד ${teamBattalion}` : null,
      testLevel === null ? null : `רמה ${testLevel}`,
      isPraying ? 'מתפלל/ת' : null,
      notes.trim() ? 'הערה' : null,
    ].filter((part) => part !== null)
    return filled.length > 0 ? filled.join(' · ') : 'כושר מוגבל, גדוד, רמת מבחן, מתפלל/ת, הערות'
  }

  function showErrors(found: Partial<Record<Field, string>>) {
    setErrors(found)
    requestAnimationFrame(() => focusFirstInvalid(FIELD_ORDER, found, formRef.current))
  }

  return (
    <Sheet title="הוספת חייל" closeLabel={addedNames.length > 0 ? 'סיימתי להוסיף' : 'סגירה'} onClose={onClose}>
      <form
        ref={formRef}
        className="form"
        aria-label="הוספת חייל"
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
      >
        {addedNames.length > 0 && (
          // The form stays open for the next soldier, so this says the last one was saved.
          <p key={addedNames.length} className="added-banner" role="status">
            <b>✓ {addedNames.at(-1)} נוסף/ה</b>
            <span>
              {addedNames.length === 1 ? 'אפשר להוסיף את הבא' : `${addedNames.length} נוספו עכשיו · אפשר להוסיף את הבא`}
            </span>
          </p>
        )}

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
              aria-invalid={errors.company ? true : undefined}
              onChange={(event) => {
                setTypedCompany(event.target.value)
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
            {existingTeam
              ? `צוות ${existingTeam.name}, פלוגה ${existingTeam.company}${existingTeam.battalion ? `, ${existingTeam.battalion}` : ''}: קיים`
              : company.trim()
                ? `צוות חדש: ${teamName.trim()}, פלוגה ${company.trim()}`
                : 'בוחרים פלוגה'}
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

        <MoreDetails description={describeExtras()}>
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
                value={teamBattalion ?? ''}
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
            <TestLevelField battalion={teamBattalion} gender={gender} value={testLevel} onChange={setTestLevel} />
          </div>

          <label className="form-field">
            <span>הערות (לא חובה)</span>
            <textarea
              value={notes}
              rows={2}
              placeholder="למשל פקטור"
              onChange={(event) => setNotes(event.target.value)}
            />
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
        </MoreDetails>

        <button type="submit" className="button primary" disabled={isSaving}>
          הוספה לרשימה
        </button>
      </form>
    </Sheet>
  )
}

// Which field an error from saving belongs to, so it is shown next to that field.
function fieldOfError(message: string): Field {
  if (message.includes('פלוגה')) return 'company'
  if (message === 'חסר צוות') return 'team'
  return 'name'
}
