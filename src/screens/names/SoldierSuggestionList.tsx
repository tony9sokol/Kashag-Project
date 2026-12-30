import type { MouseEvent, PointerEvent } from 'react'
import type { Soldier, Team } from '../../db/schema'
import { describeSoldierMarks } from '../../db/soldierValidation'
import { findTeamName } from '../teamGrouping'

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
            onPointerDown={keepInputFocused}
            onMouseDown={keepInputFocused}
            onClick={() => onChoose(soldier)}
          >
            <b>{soldier.name}</b>
            <span className="hint-text">
              {describeSoldier(soldier, teams)}
              {notStartedIds?.has(soldier.id) && ' · הקבוצה לא זינקה'}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

// Safari on iPhone moves focus on the mouse event that follows a tap, not on the pointer event.
function keepInputFocused(event: PointerEvent<HTMLButtonElement> | MouseEvent<HTMLButtonElement>): void {
  event.preventDefault()
}

function describeSoldier(soldier: Soldier, teams: Team[]): string {
  const numberPart = soldier.bib === null ? [] : [`מספר ${soldier.bib}`]
  return [...numberPart, `צוות ${findTeamName(teams, soldier.teamId)}`, ...describeSoldierMarks(soldier)].join(' · ')
}
