import { Controller } from 'react-hook-form'
import { Field } from '../../components/Field'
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
      <NameAutocompleteInput
        teams={testData.teams}
        registration={register('name')}
        onKnownSoldierPicked={(details) => {
          if (!getValues('gender')) setValue('gender', details.gender)
          if (!getValues('teamId') && details.teamId) setValue('teamId', details.teamId)
        }}
      />
      <Field label="צוות">
        <select aria-label="צוות" {...register('teamId')}>
          <option value="" />
          {testData.teams.map((team) => (
            <option key={team.id} value={team.id}>
              צוות {team.name} · פלוגה {team.company}
            </option>
          ))}
        </select>
      </Field>
      <Field label="מין">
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
      </Field>
      {testData.test.kind === 'tracks' && (
        <Field label="מסלול">
          <select aria-label="מסלול" {...register('track')}>
            <option value="" />
            {TRACK_PROFILES.map((profile) => (
              <option key={profile.name} value={profile.name}>
                {profile.name}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field label="סימון">
        <select aria-label="סימון" {...register('mark')}>
          {MARK_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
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
