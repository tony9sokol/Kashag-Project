import { useRef, useState, type FormEvent } from 'react'
import { MoreDetails } from '../../components/MoreDetails'
import { FieldMessage } from '../../components/FieldMessage'
import { TestLevelField } from '../../components/TestLevelField'
import { allowedTestLevel } from '../../db/soldierValidation'
import { fieldClass, focusFirstInvalid } from '../../components/fieldErrors'
import { addQuickSoldier, QUICK_COMPANY, QUICK_TEAM_NAME } from '../../db/rosterEditing'
import { BATTALIONS, type Battalion, type Gender, type TestLevel, type TestData } from '../../db/schema'
import { assignBib } from '../../db/soldiersRepository'
import { getActiveWaves } from '../../db/timerSelectors'
import { findOnlyTeamNamed } from '../../db/teamIdentity'
import { listCompanies } from '../teamGrouping'

type Field = 'name' | 'gender' | 'wave' | 'team' | 'company'
const FIELD_ORDER: Field[] = ['name', 'gender', 'wave', 'team', 'company']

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
  const [teamName, setTeamName] = useState('')
  const [typedCompany, setTypedCompany] = useState<string | null>(null)
  const [battalion, setBattalion] = useState<Battalion | null>(null)
  const [testLevel, setTestLevel] = useState<TestLevel | null>(null)
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [isSaving, setIsSaving] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const listedTeam = teamName.trim() ? findOnlyTeamNamed(testData.teams, teamName, battalion) : undefined
  // A start of one company already says the runner's company.
  const waveCompanies = waves.find((wave) => wave.id === startWaveId)?.companies ?? []
  const company = typedCompany ?? listedTeam?.company ?? (waveCompanies.length === 1 ? waveCompanies[0] : '')
  const clearError = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }))

  function showErrors(found: Partial<Record<Field, string>>) {
    setErrors(found)
    requestAnimationFrame(() => focusFirstInvalid(FIELD_ORDER, found, formRef.current))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const found: Partial<Record<Field, string>> = {}
    if (name.trim().length < 2) found.name = 'חסר שם מלא'
    if (!gender) found.gender = 'בוחרים בן או בת'
    if (!startWaveId) found.wave = 'בוחרים עם מי זינק/ה'
    if (teamName.trim() && !company.trim()) found.company = 'חסרה פלוגה לצוות'
    if (!gender || !startWaveId || Object.keys(found).length > 0) {
      showErrors(found)
      return
    }
    setIsSaving(true)
    const result = await addQuickSoldier(testData.test.id, {
      name,
      gender,
      startWaveId,
      teamName,
      company,
      battalion,
      testLevel: allowedTestLevel(battalion, gender, testLevel),
      notes,
    })
    if (!result.soldier) {
      setIsSaving(false)
      showErrors({ [result.error.includes('פלוגה') ? 'company' : 'name']: result.error })
      return
    }
    await assignBib(testData.test.id, result.soldier.id, bib)
    onAdded(result.soldier.name)
  }

  return (
    <form
      ref={formRef}
      noValidate
      className="form assign-form"
      aria-label={`חייל חדש למספר ${bib}`}
      onSubmit={(event) => void handleSubmit(event)}
    >
      <div className="title-row">
        <b>חדש/ה במספר {bib}</b>
        <button type="button" className="button compact" onClick={onCancel}>
          ביטול
        </button>
      </div>

      <label className={fieldClass('form-field', errors.name)} data-field="name">
        <span>שם מלא</span>
        <input
          aria-label="שם מלא"
          value={name}
          autoComplete="off"
          aria-invalid={errors.name ? true : undefined}
          onChange={(event) => {
            setName(event.target.value)
            clearError('name')
          }}
        />
        <FieldMessage id="quick-name-error" message={errors.name} />
      </label>

      <ChoiceGroup
        label="מין"
        options={[
          { value: 'M', label: 'בן' },
          { value: 'F', label: 'בת' },
        ]}
        selectedValue={gender}
        field="gender"
        error={errors.gender}
        onSelect={(value) => {
          setGender(value as Gender)
          clearError('gender')
        }}
      />

      {waves.length > 1 && (
        <ChoiceGroup
          label="זינק/ה עם"
          options={waves.map((wave) => ({ value: wave.id, label: wave.label }))}
          selectedValue={startWaveId}
          field="wave"
          error={errors.wave}
          onSelect={(value) => {
            setStartWaveId(value)
            clearError('wave')
          }}
        />
      )}

      {/* Only what the score needs is above; the rest can wait. An error inside opens it. */}
      <MoreDetails description="צוות, פלוגה, גדוד, רמת מבחן, הערות" hasError={Boolean(errors.team || errors.company)}>
        <div className="form-pair">
          <label className={fieldClass('form-field', errors.team)} data-field="team">
            <span>צוות (לא חובה)</span>
            <input
              aria-label="צוות"
              value={teamName}
              list="quick-team-names"
              inputMode="numeric"
              autoComplete="off"
              onChange={(event) => {
                setTeamName(event.target.value)
                clearError('company')
              }}
            />
            <datalist id="quick-team-names">
              {testData.teams
                .filter((team) => team.name !== QUICK_TEAM_NAME)
                .map((team) => (
                  <option key={team.id} value={team.name} />
                ))}
            </datalist>
          </label>
          <label className={fieldClass('form-field', errors.company)} data-field="company">
            <span>פלוגה</span>
            <input
              aria-label="פלוגה"
              value={company}
              list="quick-companies"
              autoComplete="off"
              aria-invalid={errors.company ? true : undefined}
              onChange={(event) => {
                setTypedCompany(event.target.value)
                clearError('company')
              }}
            />
            <datalist id="quick-companies">
              {listCompanies(testData.teams)
                .filter((listed) => listed !== QUICK_COMPANY)
                .map((listed) => (
                  <option key={listed} value={listed} />
                ))}
            </datalist>
            <FieldMessage id="quick-company-error" message={errors.company} />
          </label>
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
          <TestLevelField battalion={battalion} gender={gender} value={testLevel} onChange={setTestLevel} />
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
      </MoreDetails>

      <button type="submit" className="button primary" disabled={isSaving}>
        הוספה ומספר {bib}
      </button>
    </form>
  )
}

interface ChoiceGroupProps {
  label: string
  options: Array<{ value: string; label: string }>
  selectedValue: string | null
  field: Field
  error?: string
  onSelect: (value: string) => void
}

function ChoiceGroup({ label, options, selectedValue, field, error, onSelect }: ChoiceGroupProps) {
  return (
    <div className={fieldClass('form-field', error)} data-field={field}>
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
      <FieldMessage id={`quick-${field}-error`} message={error} />
    </div>
  )
}
