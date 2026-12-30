import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Soldier, Team } from '../../db/schema'
import { Icon } from '../../components/Icon'
import { NumberGrid } from './NumberGrid'
import { SoldierSuggestionList } from './SoldierSuggestionList'
import { findSuggestions, findUniqueExactMatch } from './soldierSearch'
import { normalizeSoldierName } from '../../db/soldiersRepository'

interface SoldierSearchFieldProps {
  soldiers: Soldier[]
  teams: Team[]
  // Shown, but marked: their team has not started.
  notStartedIds?: Set<string>
  noMatchMessage: string
  // The finish number being named, or null before one is chosen. A change empties the field
  // without replacing the element; a name typed before choosing a number is kept for it.
  bib?: number | null
  // Typing a number instead of a name goes to that finish number.
  finishNumbers?: number[]
  onChooseNumber?: (bib: number) => void
  // Shown while nothing is typed.
  children?: ReactNode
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
  bib,
  finishNumbers,
  onChooseNumber,
  children,
  onChoose,
  onAddNew,
}: SoldierSearchFieldProps) {
  const [typed, setTyped] = useState<{ bib?: number | null; text: string }>({ bib, text: '' })
  const query = typed.bib === bib || typed.bib === null ? typed.text : ''
  const [isListOpen, setIsListOpen] = useState(false)
  const hasQuery = query.trim() !== ''
  // An empty field shows no list: the whole roster under every opened number would push the
  // screen down and invite a wrong tap.
  const isNumber = finishNumbers !== undefined && /^\d+$/.test(query.trim())
  const needsNumber = bib === null && !isNumber
  const matchingNumbers = isNumber ? finishNumbers.filter((number) => String(number).startsWith(query.trim())) : []
  const suggestions = hasQuery && !isNumber && !needsNumber ? findSuggestions(soldiers, query) : []
  const hasNoMatch = hasQuery && !isNumber && !needsNumber && suggestions.length === 0
  const typedName = normalizeSoldierName(query)
  const canAddNew =
    onAddNew !== undefined &&
    !isNumber &&
    !needsNumber &&
    typedName.length >= 2 &&
    !soldiers.some((soldier) => soldier.name === typedName)
  const closeTimeoutRef = useRef<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => () => cancelPendingClose(), [])

  // Opening a number goes straight to typing. Focusing during the same commit as the tap
  // lets iPhone keep its keyboard open.
  useLayoutEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [bib])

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
    setTyped({ bib, text: nextQuery })
    setIsListOpen(true)
    if (bib === null) return
    const exactMatch = findUniqueExactMatch(soldiers, nextQuery)
    if (exactMatch) choose(exactMatch)
  }

  function choose(soldier: Soldier) {
    setTyped({ bib, text: '' })
    onChoose(soldier)
  }

  return (
    <div className="search-field">
      <input
        ref={inputRef}
        aria-label="שם מלא"
        placeholder={bib === null ? 'מקלידים מספר, או בוחרים למטה' : 'מקלידים שם'}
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
      {hasQuery && needsNumber && <p className="hint-text search-message">קודם בוחרים מספר. השם שהוקלד יישמר.</p>}
      {isNumber && matchingNumbers.length === 0 && <p className="hint-text search-message">אין מספר סיום כזה.</p>}
      {matchingNumbers.length > 0 && (
        <NumberGrid
          bibs={matchingNumbers}
          currentBib={bib ?? null}
          onChoose={(number) => {
            setTyped({ bib, text: '' })
            onChooseNumber?.(number)
          }}
        />
      )}
      {(!hasQuery || (needsNumber && !isNumber)) && children}
      {hasNoMatch && !canAddNew && <p className="hint-text search-message">{noMatchMessage}</p>}
      {isListOpen && suggestions.length > 0 && (
        <SoldierSuggestionList soldiers={suggestions} teams={teams} notStartedIds={notStartedIds} onChoose={choose} />
      )}
      {canAddNew && (
        <button type="button" className="add-new-button" onClick={() => onAddNew(typedName)}>
          <Icon name="plus" size={20} />
          <span>
            {hasNoMatch ? 'לא ברשימה: ' : ''}הוספת "{typedName}"
          </span>
        </button>
      )}
    </div>
  )
}
