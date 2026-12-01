import { useState } from 'react'
import { EmptyState } from '../../components/EmptyState'
import { MAXIMUM_WAVES, type TestData } from '../../db/schema'
import { START_GROUP_MARKS } from '../../db/soldierValidation'
import { COUNTDOWN_SECONDS, startWave } from '../../db/timerRepository'
import { getActiveWaves, getStartedMarkGroups, getStartedTeamIds } from '../../db/timerSelectors'
import { listCompanies, teamsOfCompany } from '../teamGrouping'
import { CompanyChipRow } from './CompanyChipRow'
import { MarkChipRow } from './MarkChipRow'
import { buildWaveLabel } from './waveSelection'

export function WavePicker({ testData }: { testData: TestData }) {
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([])
  const [selectedMarks, setSelectedMarks] = useState<string[]>([])
  const waitingTeams = findWaitingTeams(testData)
  const waitingMarks = findWaitingMarks(testData)
  const selectedTeams = waitingTeams.filter((team) => selectedTeamIds.includes(team.id))
  const marksToStart = waitingMarks.filter((mark) => selectedMarks.includes(mark))
  const waveLabel = buildWaveLabel(selectedTeams, testData.teams, marksToStart)
  const hasSelection = selectedTeams.length + marksToStart.length > 0
  const hasReachedWaveLimit = getActiveWaves(testData.waves).length >= MAXIMUM_WAVES

  async function handleStart() {
    const teamIds = selectedTeams.map((team) => team.id)
    await startWave(testData.test, { teamIds, markGroups: marksToStart, label: waveLabel })
    setSelectedTeamIds([])
    setSelectedMarks([])
  }

  if (testData.teams.length === 0) return <EmptyState message='אין עדיין רשימת חיילים. מעלים קובץ במסך "הגדרות".' />
  if (waitingTeams.length + waitingMarks.length === 0) return null
  return (
    <div className="card">
      <p className="section-hint">בוחרים צוותים או פלוגה שלמה. אחרי הלחיצה יש {COUNTDOWN_SECONDS} שניות ספירה לאחור.</p>
      {listCompanies(waitingTeams).map((company) => (
        <CompanyChipRow
          key={company}
          company={company}
          companyTeams={teamsOfCompany(waitingTeams, company)}
          selectedTeamIds={selectedTeamIds}
          onSelectionChange={setSelectedTeamIds}
        />
      ))}
      <MarkChipRow waitingMarks={waitingMarks} selectedMarks={selectedMarks} onSelectionChange={setSelectedMarks} />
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

function findWaitingTeams(testData: TestData) {
  const startedTeamIds = getStartedTeamIds(testData.waves)
  return testData.teams.filter((team) => !startedTeamIds.has(team.id))
}

function findWaitingMarks(testData: TestData): string[] {
  const startedMarks = getStartedMarkGroups(testData.waves)
  return START_GROUP_MARKS.filter((mark) => !startedMarks.has(mark))
}

function describeStartButton(hasSelection: boolean, waveLabel: string, hasReachedWaveLimit: boolean): string {
  if (hasReachedWaveLimit) return `הגעתם ל-${MAXIMUM_WAVES} הזנקות`
  return hasSelection ? `הזנקה: ${waveLabel}` : 'בוחרים צוות להזנקה'
}
