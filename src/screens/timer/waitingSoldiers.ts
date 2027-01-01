import type { Team, TestData } from '../../db/schema'
import { START_GROUP_IDS } from '../../db/soldierValidation'
import { ALON_RULES } from '../../scoring/rules/alonRules'
import {
  findOpenWave,
  findStartGroupsOfSoldier,
  getStartedMarkGroups,
  getStartedTeamIds,
} from '../../db/timerSelectors'
import { findWaitingCompanies } from './waitingCompanies'

export function findWaitingTeams(testData: TestData): Team[] {
  const startedTeamIds = getStartedTeamIds(testData.waves)
  return testData.teams.filter((team) => !startedTeamIds.has(team.id))
}

export function findWaitingMarks(testData: TestData): string[] {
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
    const ownGroups = findStartGroupsOfSoldier(soldier)
    if (ownGroups.some((group) => startedMarks.has(group))) return false
    return teamIds.has(soldier.teamId) || ownGroups.some((group) => marks.includes(group))
  }).length
}

// The companies on the list that did not start yet, for the button that opens the picker.
export function findListedWaitingCompanies(testData: TestData): string[] {
  return findWaitingCompanies(testData).filter((company) => countInSelection(testData, [company], [], false) > 0)
}
