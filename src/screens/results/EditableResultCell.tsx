import { useEffect, useRef, type KeyboardEvent } from 'react'
import { useToast } from '../../components/toast/toastContext'
import type { EnteredStation, Soldier } from '../../db/schema'
import { saveStationResult } from '../../db/stationResultsRepository'
import { STATION_LABELS, type Grade } from '../../scoring/types'
import { parseStationValue } from '../station/soldierSearch'

interface EditableResultCellProps {
  testId: string
  soldier: Soldier
  station: EnteredStation
  value: number | null
  grade: Grade
  isReadOnly: boolean
}

export function EditableResultCell({ testId, soldier, station, value, grade, isReadOnly }: EditableResultCellProps) {
  const showToast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const displayedValue = value === null ? '' : String(value)

  useEffect(() => {
    if (input.current && document.activeElement !== input.current) input.current.value = displayedValue
  }, [displayedValue])

  async function handleBlur() {
    const text = input.current?.value ?? ''
    if (text.trim() === displayedValue) return
    const parsedValue = parseStationValue(text)
    if (text.trim() !== '' && parsedValue === null) {
      showToast('ערך לא תקין', 'error')
      if (input.current) input.current.value = displayedValue
      return
    }
    await saveStationResult(testId, soldier.id, station, parsedValue)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') input.current?.blur()
  }

  return (
    <td className={`grade-${grade}`}>
      <input
        ref={input}
        className="cell-input"
        aria-label={`${STATION_LABELS[station]} של ${soldier.name}`}
        inputMode="decimal"
        defaultValue={displayedValue}
        disabled={isReadOnly}
        onBlur={() => void handleBlur()}
        onKeyDown={handleKeyDown}
      />
    </td>
  )
}
