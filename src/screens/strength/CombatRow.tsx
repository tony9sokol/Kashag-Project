import { setCombatResult } from '../../db/combatRepository'
import { StatusTag } from '../../components/StatusTag'
import type { Soldier } from '../../db/schema'
import { combatEventLabel, type CombatReport } from '../../scoring/combat/scoreCombat'
import { ResultCell } from './ResultCell'
import { COMBAT_CELLS } from './strengthCells'

interface CombatRowProps {
  soldier: Soldier
  combat: CombatReport
  teamLabel: string | null
  isReadOnly: boolean
  registerInput: (key: string, input: HTMLInputElement | null) => void
  onSaved: (key: string) => void
}

// A combat soldier's four exercises besides the run, each with its score once typed.
export function CombatRow({ soldier, combat, teamLabel, isReadOnly, registerInput, onSaved }: CombatRowProps) {
  const { track, outcome, finalScore } = combat
  const missingCount = COMBAT_CELLS.filter(({ field }) => typeof soldier[field] !== 'number').length
  return (
    <li className="strength-row combat-row">
      <div className="title-row">
        <div className="row-text">
          <b className="row-title">{soldier.name}</b>
          <span className="detail-text">
            {[outcome === null ? null : `ציון ${finalScore}`, `${track.label}, סף ${track.thresholdScore}`, teamLabel]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
        {outcome === null ? (
          <StatusTag tone="wait" label={describeMissing(missingCount)} />
        ) : (
          <StatusTag tone={outcome === 'passed' ? 'pass' : 'fail'} label={outcome === 'passed' ? 'עבר' : 'לא עבר'} />
        )}
      </div>
      <div className="combat-cells">
        {COMBAT_CELLS.map(({ event, field, kind }) => {
          const key = `${soldier.id}:${field}`
          const label = combatEventLabel(event, combat.track)
          const score = combat.scores[event]
          return (
            <label key={field} className="combat-cell">
              <span>{label}</span>
              <ResultCell
                kind={kind}
                label={`${label} של ${soldier.name}`}
                value={soldier[field] ?? null}
                isDisabled={isReadOnly}
                inputRef={(input) => registerInput(key, input)}
                onSave={(value) => setCombatResult(soldier.id, field, value)}
                onSaved={() => onSaved(key)}
              />
              <small>{score === null ? ' ' : `ציון ${score}`}</small>
            </label>
          )
        })}
      </div>
    </li>
  )
}

function describeMissing(count: number): string {
  if (count === 0) return 'חסרה ריצה'
  return count === 1 ? 'חסר תרגיל' : `חסרים ${count}`
}
