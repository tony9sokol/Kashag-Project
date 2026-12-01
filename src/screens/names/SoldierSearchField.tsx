import { useState } from 'react'
import type { Soldier, Team } from '../../db/schema'
import { SoldierSuggestionList } from './SoldierSuggestionList'
import { findSuggestions, findUniqueExactMatch } from './soldierSearch'

interface SoldierSearchFieldProps {
  soldiers: Soldier[]
  teams: Team[]
  noMatchMessage: string
  onChoose: (soldier: Soldier) => void
}

export function SoldierSearchField({ soldiers, teams, noMatchMessage, onChoose }: SoldierSearchFieldProps) {
  const [query, setQuery] = useState('')
  const [isListOpen, setIsListOpen] = useState(false)
  const suggestions = findSuggestions(soldiers, query)
  const hasNoMatch = query.trim() !== '' && suggestions.length === 0

  function handleQueryChange(nextQuery: string) {
    setQuery(nextQuery)
    setIsListOpen(true)
    const exactMatch = findUniqueExactMatch(soldiers, nextQuery)
    if (exactMatch) onChoose(exactMatch)
  }

  return (
    <div className="search-field">
      <input
        aria-label="שם מלא"
        placeholder="שם מלא"
        autoComplete="off"
        aria-expanded={isListOpen}
        value={query}
        onChange={(event) => handleQueryChange(event.target.value)}
        onFocus={() => setIsListOpen(true)}
        onBlur={() => setIsListOpen(false)}
      />
      {hasNoMatch && <p className="hint-text">{noMatchMessage}</p>}
      {isListOpen && suggestions.length > 0 && (
        <SoldierSuggestionList soldiers={suggestions} teams={teams} onChoose={onChoose} />
      )}
    </div>
  )
}
