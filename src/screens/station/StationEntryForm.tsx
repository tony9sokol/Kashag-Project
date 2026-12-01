import { useRef, useState, type FormEvent } from 'react'
import { useToast } from '../../components/toast/toastContext'
import type { EnteredStation, Soldier, TestData } from '../../db/schema'
import { saveStationResult } from '../../db/stationResultsRepository'
import { gradeEnteredStation } from '../../scoring/scoreSoldier'
import { collectResults } from '../../scoring/soldierReports'
import { GradeBadge } from '../GradeBadge'
import { SoldierSearchField } from './SoldierSearchField'
import { parseStationValue } from './soldierSearch'

interface StationEntryFormProps {
  testData: TestData
  station: EnteredStation
  onSaved: (soldierName: string) => void
}

export function StationEntryForm({ testData, station, onSaved }: StationEntryFormProps) {
  const showToast = useToast()
  const [soldier, setSoldier] = useState<Soldier | null>(null)
  const [valueText, setValueText] = useState('')
  const valueInput = useRef<HTMLInputElement>(null)
  const value = parseStationValue(valueText)

  function handleSoldierChosen(chosen: Soldier | null) {
    setSoldier(chosen)
    const existingValue = chosen ? collectResults(testData.stationResults, chosen.id)[station] : undefined
    setValueText(existingValue === undefined ? '' : String(existingValue))
    if (chosen) valueInput.current?.focus()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!soldier || value === null) return
    await saveStationResult(testData.test.id, soldier.id, station, value)
    showToast(`${soldier.name}: ${value} נשמר`)
    onSaved(soldier.name)
    handleSoldierChosen(null)
  }

  return (
    <form className="card stacked-form" onSubmit={(event) => void handleSubmit(event)}>
      <SoldierSearchField
        key={soldier?.id ?? 'empty'}
        soldiers={testData.soldiers}
        teams={testData.teams}
        chosenSoldier={soldier}
        noMatchMessage="אין רשום בשם הזה"
        onChoose={handleSoldierChosen}
      />
      <div className="inline-form">
        <input
          ref={valueInput}
          aria-label="תוצאה"
          placeholder="תוצאה"
          inputMode="decimal"
          value={valueText}
          disabled={!soldier}
          onChange={(event) => setValueText(event.target.value)}
        />
        {soldier && value !== null && (
          <GradeBadge grade={gradeEnteredStation(testData.test, soldier, station, value)} />
        )}
      </div>
      <button type="submit" className="wide-button" disabled={!soldier || value === null}>
        שמור והבא
      </button>
    </form>
  )
}
