import type { Soldier, StartWave, Team } from '../db/schema'
import { findWaveOfSoldier, getActiveWaves } from '../db/timerSelectors'
import { formatClockTime } from '../lib/timeFormatting'

interface StartWaveSelectProps {
  soldier: Soldier
  waves: StartWave[]
  teams: Team[]
  value: string | null
  disabled?: boolean
  className?: string
  onChange: (startWaveId: string | null) => void
}

// Who the soldier started with, for one who ran with another group than their company's.
// Empty means the usual: by company, praying or limited fitness.
export function StartWaveSelect({ soldier, waves, teams, value, disabled, className, onChange }: StartWaveSelectProps) {
  const active = getActiveWaves(waves)
  if (active.length === 0) return null
  const usual = findWaveOfSoldier(active, { ...soldier, startWaveId: null }, teams)
  const chosen = active.some((wave) => wave.id === value) ? value : null
  return (
    <label className={className ?? 'form-field'}>
      <span>זינק/ה עם</span>
      <select
        aria-label={`${soldier.name}: זינק/ה עם`}
        value={chosen ?? ''}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value || null)}
      >
        <option value="">כרגיל{usual ? ` (${usual.label})` : ''}</option>
        {active.map((wave) => (
          <option key={wave.id} value={wave.id}>
            {wave.label} · {formatClockTime(wave.startedAt)}
          </option>
        ))}
      </select>
    </label>
  )
}
