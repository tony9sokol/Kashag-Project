import type { Battalion, RoleType } from '../db/schema'
import { battalionRoleNote, roleTypesOf } from '../db/soldierValidation'

interface RoleTypeFieldProps {
  battalion: Battalion | null
  value: RoleType | null
  onChange: (roleType: RoleType | null) => void
}

// The role choice follows the battalion: in אלון and ארז everyone is staff and in גפן
// everyone is מובחר ב׳, so there the battalion says it and there is nothing to choose.
export function RoleTypeField({ battalion, value, onChange }: RoleTypeFieldProps) {
  const note = battalionRoleNote(battalion)
  return (
    <label className="form-field">
      <span>סוג תפקיד (לא חובה)</span>
      {note ? (
        <select value="" disabled>
          <option value="">{`${note}, לפי הגדוד`}</option>
        </select>
      ) : (
        <select value={value ?? ''} onChange={(event) => onChange((event.target.value || null) as RoleType | null)}>
          <option value="">ללא</option>
          {roleTypesOf(battalion).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      )}
    </label>
  )
}
