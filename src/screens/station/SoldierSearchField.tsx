import { useState } from 'react'
import type { Soldier, Team } from '../../db/schema'
import { findTeamName } from '../teamGrouping'
import { findSuggestions, findUniqueExactMatch, isSearchable } from './soldierSearch'

interface SoldierSearchFieldProps {
  soldiers: Soldier[]
  teams: Team[]
  chosenSoldier: Soldier | null
  noMatchMessage: string
  onChoose: (soldier: Soldier | null) => void
}

export function SoldierSearchField(props: SoldierSearchFieldProps) {
  const { soldiers, teams, chosenSoldier, noMatchMessage, onChoose } = props
  const [query, setQuery] = useState(chosenSoldier?.name ?? '')
  const suggestions = chosenSoldier ? [] : findSuggestions(soldiers, query)
  const hasNoMatch = !chosenSoldier && suggestions.length === 0 && isSearchable(query)

  function handleQueryChange(nextQuery: string) {
    setQuery(nextQuery)
    const exactMatch = findUniqueExactMatch(soldiers, nextQuery)
    if (exactMatch) onChoose(exactMatch)
  }

  return (
    <div className="search-field">
      <input
        aria-label="שם מלא"
        placeholder="שם מלא"
        autoComplete="off"
        value={query}
        onChange={(event) => handleQueryChange(event.target.value)}
        onFocus={() => chosenSoldier && onChoose(null)}
      />
      {hasNoMatch && <p className="hint-text">{noMatchMessage}</p>}
      {suggestions.length > 0 && (
        <ul className="suggestion-list" role="listbox" aria-label="הצעות">
          {suggestions.map((soldier) => (
            <li key={soldier.id} role="option" aria-selected={false}>
              <button type="button" onClick={() => onChoose(soldier)}>
                <b>{soldier.name}</b>
                <span className="hint-text">{describeSoldier(soldier, teams)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function describeSoldier(soldier: Soldier, teams: Team[]): string {
  const parts = [`צוות ${findTeamName(teams, soldier.teamId)}`]
  if (soldier.bib !== null) parts.unshift(`מספר ${soldier.bib}`)
  if (soldier.track) parts.push(soldier.track)
  return parts.join(' · ')
}
