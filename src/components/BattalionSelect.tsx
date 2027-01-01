import { BATTALIONS, type Battalion } from '../db/schema'

interface BattalionSelectProps {
  label: string
  value: Battalion | null
  onChange: (battalion: Battalion | null) => void
}

export function BattalionSelect({ label, value, onChange }: BattalionSelectProps) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <select value={value ?? ''} onChange={(event) => onChange((event.target.value || null) as Battalion | null)}>
        <option value="">ללא</option>
        {BATTALIONS.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}
