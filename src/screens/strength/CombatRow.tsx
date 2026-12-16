import { setCombatResult } from '../../db/combatRepository'
import type { Soldier } from '../../db/schema'
import { combatEventLabel, type CombatReport } from '../../scoring/combat/scoreCombat'
import { ResultCell } from './ResultCell'
import { COMBAT_CELLS } from './strengthCells'

interface CombatRowProps {
  soldier: Soldier
  combat: CombatReport
  isReadOnly: boolean
  registerInput: (key: string, input: HTMLInputElement | null) => void
  onSaved: (key: string) => void
}

// A combat soldier's four exercises besides the run, each with its score once typed.
export function CombatRow({ soldier, combat, isReadOnly, registerInput, onSaved }: CombatRowProps) {
  const status =
    combat.outcome === null
      ? `${combat.track.label} · סף ${combat.track.thresholdScore}`
      : `${combat.outcome === 'passed' ? 'עבר' : 'לא עבר'} · ציון ${combat.finalScore} (סף ${combat.track.thresholdScore})`
  return (
    <li className={`strength-row combat-row ${combat.outcome ? `is-${combat.outcome}` : ''}`.trim()}>
      <div className="strength-who">
        <b>{soldier.name}</b>
        <span className="strength-status">{status}</span>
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
              <small>{score === null ? ' ' : score}</small>
            </label>
          )
        })}
      </div>
    </li>
  )
}
