import { CompanyLetterPicker } from '../CompanyLetterPicker'
import { useState, type FormEvent } from 'react'
import { BattalionSelect } from '../../components/BattalionSelect'
import { SegmentedControl } from '../../components/SegmentedControl'
import { GENDER_OPTIONS, LIMITED_FITNESS_OPTIONS } from '../../components/soldierOptions'
import { StartWaveSelect } from '../../components/StartWaveSelect'
import { TestLevelField } from '../../components/TestLevelField'
import { updateSoldier } from '../../db/rosterEditing'
import { type Battalion, type Gender, type Soldier, type StartWave, type Team, type TestLevel } from '../../db/schema'
import { allowedTestLevel, testLevelOf } from '../../db/soldierValidation'

interface EditSoldierFormProps {
  soldier: Soldier
  teams: Team[]
  waves?: StartWave[]
  onClose: () => void
}

// Fixing a soldier's details after the list is in: name, team, company, gender and the rest.
// Their finish number and results stay.
export function EditSoldierForm({ soldier, teams, waves = [], onClose }: EditSoldierFormProps) {
  const team = teams.find((each) => each.id === soldier.teamId)
  const [name, setName] = useState(soldier.name)
  const [teamName, setTeamName] = useState(team?.name ?? '')
  const [company, setCompany] = useState(team?.company ?? '')
  const [gender, setGender] = useState<Gender>(soldier.gender)
  const [limitedFitnessLevel, setLimitedFitnessLevel] = useState(soldier.limitedFitnessLevel)
  const [battalion, setBattalion] = useState<Battalion | null>(soldier.battalion ?? team?.battalion ?? null)
  const [testLevel, setTestLevel] = useState<TestLevel | null>(testLevelOf(soldier))
  const [isPraying, setIsPraying] = useState(soldier.isPraying)
  const [startWaveId, setStartWaveId] = useState(soldier.startWaveId ?? null)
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
      startWaveId,
    })
    setIsSaving(false)
    if (result.error) setError(result.error)
    else onClose()
  }

  return (
    <form
      className="form"
      aria-label={`עריכת ${soldier.name}`}
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
    >
      <label className="form-field">
        <span>שם מלא</span>
        <input aria-label="שם מלא" value={name} autoComplete="off" onChange={(event) => setName(event.target.value)} />
      </label>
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
      <div className="form-field">
        <span>פלוגה</span>
        <CompanyLetterPicker company={company} onChange={setCompany} />
      </div>
      <div className="form-field">
        <span>מין</span>
        <SegmentedControl label="מין" options={GENDER_OPTIONS} value={gender} onChange={setGender} />
      </div>
      <div className="form-field">
        <span>כושר מוגבל (כ"מ)</span>
        <SegmentedControl
          label="כושר מוגבל"
          options={LIMITED_FITNESS_OPTIONS}
          value={limitedFitnessLevel}
          onChange={setLimitedFitnessLevel}
        />
      </div>
      <div className="form-pair">
        <BattalionSelect label="גדוד" value={battalion} onChange={setBattalion} />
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
      <StartWaveSelect soldier={soldier} waves={waves} teams={teams} value={startWaveId} onChange={setStartWaveId} />
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="button primary" disabled={isSaving}>
        שמירה
      </button>
    </form>
  )
}
