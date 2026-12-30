import { useState } from 'react'
import { MAXIMUM_WAVES, type Team, type TestData } from '../../db/schema'
import { START_GROUP_IDS } from '../../db/soldierValidation'
import { ALON_RULES } from '../../scoring/rules/alonRules'
import { COUNTDOWN_SECONDS, startWave } from '../../db/timerRepository'
import { findOpenWave, getActiveWaves, getStartedMarkGroups, getStartedTeamIds } from '../../db/timerSelectors'
import { ChoiceChipRow } from './ChoiceChipRow'
import { findWaitingCompanies } from './waitingCompanies'
import { buildWaveLabel, findMarkLabel } from './waveSelection'

// Everyone still waiting, in one start: also whoever is added to the list later.
const EVERYONE_LABEL = 'כולם'

export function WavePicker({ testData, takesTimer = true }: { testData: TestData; takesTimer?: boolean }) {
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([])
  const [selectedMarks, setSelectedMarks] = useState<string[]>([])
  const waitingCompanies = findWaitingCompanies(testData)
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
    // Everyone is one open start, so whoever is listed or added later belongs to it too.
    const selection = isEveryoneSelected
      ? { teamIds: [], markGroups: [], companies: [], label: EVERYONE_LABEL }
      : {
          teamIds: findWaitingTeams(testData)
            .filter((team) => companiesToStart.includes(team.company))
            .map((team) => team.id),
          markGroups: marksToStart,
          companies: companiesToStart,
          label: waveLabel,
        }
    await startWave(testData.test, selection, takesTimer)
    setSelectedCompanies([])
    setSelectedMarks([])
  }

  if (waitingCompanies.length + waitingMarks.length === 0) return null
  return (
    <div className="card">
      <p className="section-hint">
        בוחרים מי מזנק, גם בלי רשימה: את השמות אפשר להוסיף על מספרי ההגעה. אחרי הלחיצה יש {COUNTDOWN_SECONDS} שניות
        ספירה לאחור.
      </p>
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

function findWaitingTeams(testData: TestData): Team[] {
  const startedTeamIds = getStartedTeamIds(testData.waves)
  return testData.teams.filter((team) => !startedTeamIds.has(team.id))
}

function findWaitingMarks(testData: TestData): string[] {
  if (findOpenWave(testData.waves)) return []
  const startedMarks = getStartedMarkGroups(testData.waves)
  // Praying soldiers start either all together or as men and women apart, not both ways.
  const { prayingStartGroupId, prayingStartGroupIdsByGender } = ALON_RULES
  const genderGroups = Object.values(prayingStartGroupIdsByGender)
  const hasStartedApart = genderGroups.some((group) => startedMarks.has(group))
  return START_GROUP_IDS.filter(
    (startGroupId) =>
      !startedMarks.has(startGroupId) &&
      !(startGroupId === prayingStartGroupId && hasStartedApart) &&
      !(genderGroups.includes(startGroupId) && startedMarks.has(prayingStartGroupId)),
  )
}

function describeStartButton(hasSelection: boolean, waveLabel: string, hasReachedWaveLimit: boolean): string {
  if (hasReachedWaveLimit) return `הגעתם ל-${MAXIMUM_WAVES} הזנקות`
  return hasSelection ? `הזנקה: ${waveLabel}` : 'בוחרים מי מזנק'
}
