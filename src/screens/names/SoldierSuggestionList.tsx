import type { Soldier, Team } from '../../db/schema'
import { describeSoldierMarks } from '../../db/soldierValidation'
import { findTeamLabel } from '../teamGrouping'
import { keepInputFocused } from '../../components/keepInputFocused'

interface SoldierSuggestionListProps {
  soldiers: Soldier[]
  teams: Team[]
  notStartedIds?: Set<string>
  onChoose: (soldier: Soldier) => void
}

export function SoldierSuggestionList({ soldiers, teams, notStartedIds, onChoose }: SoldierSuggestionListProps) {
  return (
    <ul className="suggestion-list" role="listbox" aria-label="הצעות">
      {soldiers.map((soldier) => (
        <li key={soldier.id} role="option" aria-selected={false}>
          <button
            type="button"
            className="row"
            onPointerDown={keepInputFocused}
            onMouseDown={keepInputFocused}
            onClick={() => onChoose(soldier)}
          >
            <span className="row-text">
              <span className="row-title">{soldier.name}</span>
              <span className="detail-text">
                {describeSoldier(soldier, teams)}
                {notStartedIds?.has(soldier.id) && ' · הקבוצה לא זינקה'}
              </span>
            </span>
            {soldier.bib !== null && <span className="taken-number">כבר במספר {soldier.bib}</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}

function describeSoldier(soldier: Soldier, teams: Team[]): string {
  return [findTeamLabel(teams, soldier.teamId), ...describeSoldierMarks(soldier)].join(' · ')
}
