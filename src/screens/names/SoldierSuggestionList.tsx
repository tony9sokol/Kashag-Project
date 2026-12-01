import type { PointerEvent } from 'react'
import type { Soldier, Team } from '../../db/schema'
import { describeSoldierMarks } from '../../db/soldierValidation'
import { findTeamName } from '../teamGrouping'

interface SoldierSuggestionListProps {
  soldiers: Soldier[]
  teams: Team[]
  onChoose: (soldier: Soldier) => void
}

export function SoldierSuggestionList({ soldiers, teams, onChoose }: SoldierSuggestionListProps) {
  return (
    <ul className="suggestion-list" role="listbox" aria-label="הצעות">
      {soldiers.map((soldier) => (
        <li key={soldier.id} role="option" aria-selected={false}>
          <button type="button" onPointerDown={keepInputFocused} onClick={() => onChoose(soldier)}>
            <b>{soldier.name}</b>
            <span className="hint-text">{describeSoldier(soldier, teams)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function keepInputFocused(event: PointerEvent<HTMLButtonElement>): void {
  event.preventDefault()
}

function describeSoldier(soldier: Soldier, teams: Team[]): string {
  const numberPart = soldier.bib === null ? [] : [`מספר ${soldier.bib}`]
  return [...numberPart, `צוות ${findTeamName(teams, soldier.teamId)}`, ...describeSoldierMarks(soldier)].join(' · ')
}
