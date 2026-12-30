import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Soldier, Team } from '../../db/schema'
import { SoldierSuggestionList } from './SoldierSuggestionList'
import { findSuggestions, findUniqueExactMatch } from './soldierSearch'
import { normalizeSoldierName } from '../../db/soldiersRepository'

interface SoldierSearchFieldProps {
  soldiers: Soldier[]
  teams: Team[]
  // Shown, but marked: their team has not started.
  notStartedIds?: Set<string>
  noMatchMessage: string
  onChoose: (soldier: Soldier) => void
  // Offered under the suggestions for a name that is not on the list.
  onAddNew?: (name: string) => void
}

export const LIST_CLOSE_DELAY_MILLISECONDS = 300

export function SoldierSearchField({
  soldiers,
  teams,
  notStartedIds,
  noMatchMessage,
  onChoose,
  onAddNew,
}: SoldierSearchFieldProps) {
  const [query, setQuery] = useState('')
  const [isListOpen, setIsListOpen] = useState(false)
  const hasQuery = query.trim() !== ''
  // An empty field shows no list: the whole roster under every opened number would push the
  // screen down and invite a wrong tap.
  const suggestions = hasQuery ? findSuggestions(soldiers, query) : []
  const hasNoMatch = hasQuery && suggestions.length === 0
  const typedName = normalizeSoldierName(query)
  const canAddNew =
    onAddNew !== undefined && typedName.length >= 2 && !soldiers.some((soldier) => soldier.name === typedName)
  const closeTimeoutRef = useRef<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => () => cancelPendingClose(), [])

  // Opening a number goes straight to typing. Focusing during the same commit as the tap
  // lets iPhone keep its keyboard open.
  useLayoutEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [])

  function cancelPendingClose() {
    if (closeTimeoutRef.current !== null) window.clearTimeout(closeTimeoutRef.current)
    closeTimeoutRef.current = null
  }

  // On iPhone, tapping a suggestion first hides the keyboard and blurs the input.
  // Closing the list right away would remove the button before the tap lands on it,
  // so the list stays open a moment longer to let the tap reach its suggestion.
  function closeListSoon() {
    cancelPendingClose()
    closeTimeoutRef.current = window.setTimeout(() => setIsListOpen(false), LIST_CLOSE_DELAY_MILLISECONDS)
  }

  function handleQueryChange(nextQuery: string) {
    setQuery(nextQuery)
    setIsListOpen(true)
    const exactMatch = findUniqueExactMatch(soldiers, nextQuery)
    if (exactMatch) onChoose(exactMatch)
  }

  return (
    <div className="search-field">
      <input
        ref={inputRef}
        aria-label="שם מלא"
        placeholder="שם מלא"
        autoComplete="off"
        aria-expanded={isListOpen}
        value={query}
        onChange={(event) => handleQueryChange(event.target.value)}
        onFocus={() => {
          cancelPendingClose()
          setIsListOpen(true)
        }}
        onBlur={closeListSoon}
      />
      {hasNoMatch && !canAddNew && <p className="hint-text">{noMatchMessage}</p>}
      {isListOpen && suggestions.length > 0 && (
        <SoldierSuggestionList soldiers={suggestions} teams={teams} notStartedIds={notStartedIds} onChoose={onChoose} />
      )}
      {canAddNew && (
        <button type="button" className="add-new-button" onClick={() => onAddNew(typedName)}>
          <span aria-hidden="true">+</span> {hasNoMatch ? 'לא ברשימה: ' : ''}הוספת "{typedName}"
        </button>
      )}
    </div>
  )
}
