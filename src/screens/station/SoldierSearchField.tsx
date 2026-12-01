import { useState } from 'react'
import type { Soldier, TestData } from '../../db/schema'
import { findTeamName } from '../teamGrouping'
import { findSuggestions, findUniqueExactMatch } from './soldierSearch'

interface SoldierSearchFieldProps {
  testData: TestData
  chosenSoldier: Soldier | null
  onChoose: (soldier: Soldier | null) => void
}

export function SoldierSearchField({ testData, chosenSoldier, onChoose }: SoldierSearchFieldProps) {
  const [query, setQuery] = useState(chosenSoldier?.name ?? '')
  const suggestions = chosenSoldier ? [] : findSuggestions(testData.soldiers, query)

  function handleQueryChange(nextQuery: string) {
    setQuery(nextQuery)
    const exactMatch = findUniqueExactMatch(testData.soldiers, nextQuery)
    if (exactMatch) onChoose(exactMatch)
  }

  return (
    <div className="search-field">
      <input
        aria-label="שם מלא"
        placeholder="מקלידים שם מלא"
        autoComplete="off"
        value={query}
        onChange={(event) => handleQueryChange(event.target.value)}
        onFocus={() => chosenSoldier && onChoose(null)}
      />
      {suggestions.length > 0 && (
        <ul className="suggestion-list" role="listbox" aria-label="הצעות">
          {suggestions.map((soldier) => (
            <li key={soldier.id} role="option" aria-selected={false}>
              <button type="button" onClick={() => onChoose(soldier)}>
                <b>{soldier.name}</b>
                <span className="hint-text">
                  מספר {soldier.bib ?? '—'} · צוות {findTeamName(testData.teams, soldier.teamId)}
                  {soldier.track ? ` · ${soldier.track}` : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
