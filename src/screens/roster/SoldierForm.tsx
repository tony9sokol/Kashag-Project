import { Controller } from 'react-hook-form'
import { SegmentedControl } from '../../components/SegmentedControl'
import type { Soldier, TestData } from '../../db/schema'
import { GENDER_OPTIONS, MARK_OPTIONS } from '../../db/soldierValidation'
import { TRACK_PROFILES } from '../../scoring/tracks'
import { NameAutocompleteInput } from './NameAutocompleteInput'
import { useSoldierForm } from './useSoldierForm'

interface SoldierFormProps {
  testData: TestData
  editedSoldier: Soldier | null
  onDone: () => void
}

export function SoldierForm({ testData, editedSoldier, onDone }: SoldierFormProps) {
  const { form, handleSave } = useSoldierForm(testData, editedSoldier, onDone)
  const { register, control, formState, setValue, getValues } = form
  const firstError = Object.values(formState.errors)[0]?.message

  return (
    <form className="card soldier-form" onSubmit={handleSave} noValidate>
      <h2 className="section-title">{editedSoldier ? `עריכת ${editedSoldier.name}` : 'רישום חייל'}</h2>
      <div className="form-grid">
        <input
          aria-label="מספר"
          placeholder="מספר"
          inputMode="numeric"
          className="bib-input"
          {...register('bibText')}
        />
        <NameAutocompleteInput
          teams={testData.teams}
          registration={register('name')}
          onKnownSoldierPicked={(details) => {
            if (!getValues('gender')) setValue('gender', details.gender)
            if (!getValues('teamId') && details.teamId) setValue('teamId', details.teamId)
          }}
        />
      </div>
      <select aria-label="צוות" {...register('teamId')}>
        <option value="">בוחרים צוות</option>
        {testData.teams.map((team) => (
          <option key={team.id} value={team.id}>
            {team.name} · {team.company}
          </option>
        ))}
      </select>
      <Controller
        control={control}
        name="gender"
        render={({ field }) => (
          <SegmentedControl
            label="מין"
            options={GENDER_OPTIONS}
            value={field.value as 'M' | 'F'}
            onChange={field.onChange}
          />
        )}
      />
      {testData.test.kind === 'tracks' && (
        <select aria-label="מסלול" {...register('track')}>
          <option value="">בוחרים מסלול</option>
          {TRACK_PROFILES.map((profile) => (
            <option key={profile.name} value={profile.name}>
              {profile.name}
            </option>
          ))}
        </select>
      )}
      <select aria-label="סימון" {...register('mark')}>
        {MARK_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {firstError && <p className="field-error">{firstError}</p>}
      <div className="control-row">
        <button type="submit" className="wide-button" disabled={formState.isSubmitting}>
          שמירה
        </button>
        {editedSoldier && (
          <button type="button" className="wide-button secondary" onClick={onDone}>
            ביטול
          </button>
        )}
      </div>
    </form>
  )
}
