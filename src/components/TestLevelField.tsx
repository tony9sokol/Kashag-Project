import type { Battalion, Gender, TestLevel } from '../db/schema'
import { battalionRoleNote, testLevelsOf } from '../db/soldierValidation'

interface TestLevelFieldProps {
  battalion: Battalion | null
  // Until a gender is chosen, all three levels.
  gender: Gender | null
  value: TestLevel | null
  onChange: (level: TestLevel | null) => void
}

// The combat test level (רמת מבחן) stands for the role without naming it. The choices follow
// the gender (women 1 or 2, men 1 to 3) and the battalion: in אלון and ארז everyone is staff
// and in גפן everyone is מובחר ב׳, so there the battalion says it and there is nothing to choose.
export function TestLevelField({ battalion, gender, value, onChange }: TestLevelFieldProps) {
  const note = battalionRoleNote(battalion)
  const levels = testLevelsOf(battalion, gender)
  return (
    <label className="form-field">
      <span>רמת מבחן (לא חובה)</span>
      {note ? (
        <select value="" disabled>
          <option value="">{`${note}, לפי הגדוד`}</option>
        </select>
      ) : (
        <select
          value={value && levels.includes(value) ? value : ''}
          onChange={(event) => onChange(event.target.value ? (Number(event.target.value) as TestLevel) : null)}
        >
          <option value="">ללא (מטה)</option>
          {levels.map((level) => (
            <option key={level} value={level}>
              {`רמה ${level}`}
            </option>
          ))}
        </select>
      )}
    </label>
  )
}
