import type { Soldier, Team, TestData } from '../db/schema'
import { findWaveOfSoldier, getLiveFinishes } from '../db/timerSelectors'
import { scoreSoldier } from './scoreSoldier'
import type { SoldierScore } from './types'

const MILLISECONDS_PER_SECOND = 1000
const UNKNOWN_COMPANY = 'לא משויך'

export interface SoldierReport {
  soldier: Soldier
  teamName: string
  company: string
  runSeconds: number | null
  score: SoldierScore
}

export function buildSoldierReports(testData: TestData): SoldierReport[] {
  const teamsById = new Map(testData.teams.map((team) => [team.id, team]))
  return testData.soldiers
    .map((soldier) => buildSoldierReport(testData, soldier, teamsById.get(soldier.teamId)))
    .sort(compareReports)
}

export function calculateRunSeconds(testData: TestData, soldier: Soldier): number | null {
  if (soldier.bib === null) return null
  const finish = getLiveFinishes(testData.finishes).find((liveFinish) => liveFinish.bib === soldier.bib)
  const wave = findWaveOfSoldier(testData.waves, soldier)
  if (!finish || !wave) return null
  return Math.floor((finish.finishedAt - wave.startedAt) / MILLISECONDS_PER_SECOND)
}

function buildSoldierReport(testData: TestData, soldier: Soldier, team: Team | undefined): SoldierReport {
  const runSeconds = calculateRunSeconds(testData, soldier)
  return {
    soldier,
    teamName: team?.name ?? '',
    company: team?.company || UNKNOWN_COMPANY,
    runSeconds,
    score: scoreSoldier(testData.test, soldier, runSeconds),
  }
}

function compareReports(first: SoldierReport, second: SoldierReport): number {
  return (
    first.company.localeCompare(second.company, 'he') ||
    first.teamName.localeCompare(second.teamName, 'he', { numeric: true }) ||
    first.soldier.name.localeCompare(second.soldier.name, 'he')
  )
}
