import type { Soldier, StationResult, Team, TestData } from '../db/schema'
import { findWaveOfTeam, getLiveFinishes } from '../db/timerSelectors'
import { scoreSoldier } from './scoreSoldier'
import type { Results, SoldierScore } from './types'

const MILLISECONDS_PER_SECOND = 1000
const UNKNOWN_COMPANY = 'לא משויך'

export interface SoldierReport {
  soldier: Soldier
  teamName: string
  company: string
  runSeconds: number | null
  results: Results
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
  const wave = findWaveOfTeam(testData.waves, soldier.teamId)
  if (!finish || !wave) return null
  return Math.floor((finish.finishedAt - wave.startedAt) / MILLISECONDS_PER_SECOND)
}

export function collectResults(stationResults: StationResult[], soldierId: string): Results {
  const soldierResults = stationResults.filter((result) => result.soldierId === soldierId)
  return Object.fromEntries(soldierResults.map((result) => [result.station, result.value]))
}

function buildSoldierReport(testData: TestData, soldier: Soldier, team: Team | undefined): SoldierReport {
  const runSeconds = calculateRunSeconds(testData, soldier)
  const results = collectResults(testData.stationResults, soldier.id)
  return {
    soldier,
    teamName: team?.name ?? '',
    company: team?.company || UNKNOWN_COMPANY,
    runSeconds,
    results,
    score: scoreSoldier(testData.test, soldier, results, runSeconds),
  }
}

function compareReports(first: SoldierReport, second: SoldierReport): number {
  return (
    first.company.localeCompare(second.company, 'he') ||
    first.teamName.localeCompare(second.teamName, 'he', { numeric: true }) ||
    first.soldier.name.localeCompare(second.soldier.name, 'he')
  )
}
