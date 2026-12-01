import { useState } from 'react'
import { EmptyState } from '../../components/EmptyState'
import { MAXIMUM_WAVES, type TestData } from '../../db/schema'
import { COUNTDOWN_SECONDS, startWave } from '../../db/timerRepository'
import { getActiveWaves, getStartedTeamIds } from '../../db/timerSelectors'
import { listCompanies, teamsOfCompany } from '../teamGrouping'
import { CompanyChipRow } from './CompanyChipRow'
import { buildWaveLabel } from './waveSelection'

export function WavePicker({ testData }: { testData: TestData }) {
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([])
  const startedTeamIds = getStartedTeamIds(testData.waves)
  const waitingTeams = testData.teams.filter((team) => !startedTeamIds.has(team.id))
  const selectedTeams = waitingTeams.filter((team) => selectedTeamIds.includes(team.id))
  const waveLabel = buildWaveLabel(selectedTeams, testData.teams)
  const hasReachedWaveLimit = getActiveWaves(testData.waves).length >= MAXIMUM_WAVES

  async function handleStart() {
    await startWave(
      testData.test,
      selectedTeams.map((team) => team.id),
      waveLabel,
    )
    setSelectedTeamIds([])
  }

  if (testData.teams.length === 0) return <EmptyState message='אין צוותים. מוסיפים אותם במסך "הגדרות".' />
  if (waitingTeams.length === 0) return null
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
      <button
        type="button"
        className="wide-button start-button"
        disabled={selectedTeams.length === 0 || hasReachedWaveLimit}
        onClick={() => void handleStart()}
      >
        {describeStartButton(selectedTeams.length, waveLabel, hasReachedWaveLimit)}
      </button>
    </div>
  )
}

function describeStartButton(selectedCount: number, waveLabel: string, hasReachedWaveLimit: boolean): string {
  if (hasReachedWaveLimit) return `הגעתם ל-${MAXIMUM_WAVES} הזנקות`
  return selectedCount > 0 ? `הזנקה: ${waveLabel}` : 'בוחרים צוות להזנקה'
}
