import type { Team, TestData } from '../../db/schema'
import { START_GROUP_IDS } from '../../db/soldierValidation'
import { findOpenWave, findStartGroupOfSoldier, getStartedMarkGroups, getStartedTeamIds } from '../../db/timerSelectors'
import { findWaitingCompanies } from './waitingCompanies'

export function findWaitingTeams(testData: TestData): Team[] {
  const startedTeamIds = getStartedTeamIds(testData.waves)
  return testData.teams.filter((team) => !startedTeamIds.has(team.id))
}

export function findWaitingMarks(testData: TestData): string[] {
  if (findOpenWave(testData.waves)) return []
  const startedMarks = getStartedMarkGroups(testData.waves)
  return START_GROUP_IDS.filter((startGroupId) => !startedMarks.has(startGroupId))
}

export function countInSelection(
  testData: TestData,
  companies: string[],
  marks: string[],
  isEveryone: boolean,
): number {
  const startedMarks = getStartedMarkGroups(testData.waves)
  const waitingTeams = findWaitingTeams(testData)
  const teamIds = new Set(
    waitingTeams.filter((team) => isEveryone || companies.includes(team.company)).map((team) => team.id),
  )
  return testData.soldiers.filter((soldier) => {
    const mark = findStartGroupOfSoldier(soldier)
    if (mark !== null && startedMarks.has(mark)) return false
    return teamIds.has(soldier.teamId) || (mark !== null && marks.includes(mark))
  }).length
}

// The companies on the list that did not start yet, for the button that opens the picker.
export function findListedWaitingCompanies(testData: TestData): string[] {
  return findWaitingCompanies(testData).filter((company) => countInSelection(testData, [company], [], false) > 0)
}
