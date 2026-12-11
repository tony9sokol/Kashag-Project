import { useState } from 'react'
import { MAXIMUM_WAVES, type Team, type TestData } from '../../db/schema'
import { START_GROUP_IDS } from '../../db/soldierValidation'
import { COUNTDOWN_SECONDS, startWave } from '../../db/timerRepository'
import { findOpenWave, getActiveWaves, getStartedMarkGroups, getStartedTeamIds } from '../../db/timerSelectors'
import { listCompanies } from '../teamGrouping'
import { ChoiceChipRow } from './ChoiceChipRow'
import { buildWaveLabel, findMarkLabel } from './waveSelection'

export function WavePicker({ testData }: { testData: TestData }) {
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([])
  const [selectedMarks, setSelectedMarks] = useState<string[]>([])
  const waitingTeams = findWaitingTeams(testData)
  const waitingCompanies = listCompanies(waitingTeams)
  const waitingMarks = findWaitingMarks(testData)
  const companiesToStart = waitingCompanies.filter((company) => selectedCompanies.includes(company))
  const marksToStart = waitingMarks.filter((mark) => selectedMarks.includes(mark))
  const isEveryoneSelected =
    companiesToStart.length === waitingCompanies.length && marksToStart.length === waitingMarks.length
  const waveLabel = isEveryoneSelected ? EVERYONE_LABEL : buildWaveLabel(companiesToStart, marksToStart)
  const hasSelection = companiesToStart.length + marksToStart.length > 0
  const hasReachedWaveLimit = getActiveWaves(testData.waves).length >= MAXIMUM_WAVES

  function toggleEveryone() {
    setSelectedCompanies(isEveryoneSelected ? [] : waitingCompanies)
    setSelectedMarks(isEveryoneSelected ? [] : waitingMarks)
  }

  async function handleStart() {
    const teamIds = waitingTeams.filter((team) => companiesToStart.includes(team.company)).map((team) => team.id)
    await startWave(testData.test, { teamIds, markGroups: marksToStart, label: waveLabel })
    setSelectedCompanies([])
    setSelectedMarks([])
  }

  if (testData.teams.length === 0) return <StartWithoutList testData={testData} />
  if (waitingCompanies.length + waitingMarks.length === 0) return null
  return (
    <div className="card">
      <p className="section-hint">בוחרים פלוגות להזנקה. אחרי הלחיצה יש {COUNTDOWN_SECONDS} שניות ספירה לאחור.</p>
      <button
        type="button"
        aria-pressed={isEveryoneSelected}
        className={`chip everyone-chip ${isEveryoneSelected ? 'selected' : ''}`.trim()}
        onClick={toggleEveryone}
      >
        כולם ביחד
      </button>
      <ChoiceChipRow
        label="פלוגות"
        choices={waitingCompanies.map((company) => ({ value: company, label: company }))}
        selectedValues={selectedCompanies}
        onSelectionChange={setSelectedCompanies}
      />
      <ChoiceChipRow
        label="סימונים"
        choices={waitingMarks.map((mark) => ({ value: mark, label: findMarkLabel(mark) }))}
        selectedValues={selectedMarks}
        onSelectionChange={setSelectedMarks}
      />
      <button
        type="button"
        className="wide-button start-button"
        disabled={!hasSelection || hasReachedWaveLimit}
        onClick={() => void handleStart()}
      >
        {describeStartButton(hasSelection, waveLabel, hasReachedWaveLimit)}
      </button>
    </div>
  )
}

// Everyone who has not started yet, in one wave: all waiting companies and mark groups.
const EVERYONE_LABEL = 'כולם'

function findWaitingTeams(testData: TestData): Team[] {
  if (findOpenWave(testData.waves)) return []
  const startedTeamIds = getStartedTeamIds(testData.waves)
  return testData.teams.filter((team) => !startedTeamIds.has(team.id))
}

function findWaitingMarks(testData: TestData): string[] {
  if (findOpenWave(testData.waves)) return []
  const startedMarks = getStartedMarkGroups(testData.waves)
  return START_GROUP_IDS.filter((startGroupId) => !startedMarks.has(startGroupId))
}

function describeStartButton(hasSelection: boolean, waveLabel: string, hasReachedWaveLimit: boolean): string {
  if (hasReachedWaveLimit) return `הגעתם ל-${MAXIMUM_WAVES} הזנקות`
  return hasSelection ? `הזנקה: ${waveLabel}` : 'בוחרים פלוגה להזנקה'
}

// No list yet: one start for everyone. Names are added on the finish numbers afterwards.
function StartWithoutList({ testData }: { testData: TestData }) {
  if (findOpenWave(testData.waves)) return null
  return (
    <div className="card">
      <p className="section-hint">
        אין רשימה? אפשר להזניק את כולם עכשיו ולהוסיף את השמות במסך "שמות" אחרי שמגיעים. אחרי הלחיצה יש{' '}
        {COUNTDOWN_SECONDS} שניות ספירה לאחור.
      </p>
      <button
        type="button"
        className="wide-button start-button"
        onClick={() => void startWave(testData.test, { teamIds: [], markGroups: [], label: EVERYONE_LABEL })}
      >
        הזנקה: כולם
      </button>
    </div>
  )
}
