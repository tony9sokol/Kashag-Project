import type { Finish, Soldier, StartWave, Team, TestData } from '../db/schema'
import { findWaveOfSoldier, getLiveFinishes } from '../db/timerSelectors'
import { finalScore, pushUpsScore, pushUpsStatus, type PushUpsStatus } from './pushUps'
import { scoreSoldier } from './scoreSoldier'
import type { SoldierScore } from './types'

const MILLISECONDS_PER_SECOND = 1000
const UNKNOWN_COMPANY = 'לא משויך'

export interface SoldierReport {
  soldier: Soldier
  teamName: string
  company: string
  runSeconds: number | null
  wave: StartWave | null
  timingIssue: string | null
  score: SoldierScore
  pushUps: PushUpsStatus
  pushUpsScore: number | null
  // Weighted run and push-ups; null for walking or while a part is missing.
  finalScore: number | null
}

export function buildSoldierReports(testData: TestData): SoldierReport[] {
  const teamsById = new Map(testData.teams.map((team) => [team.id, team]))
  return testData.soldiers
    .map((soldier) => buildSoldierReport(testData, soldier, teamsById.get(soldier.teamId)))
    .sort(compareReports)
}

export function calculateRunSeconds(testData: TestData, soldier: Soldier): number | null {
  if (soldier.bib === null) return null
  const finish = findFinish(testData, soldier)
  const wave = findWaveOfSoldier(testData.waves, soldier, testData.teams)
  return elapsedSeconds(finish, wave)
}

function findFinish(testData: TestData, soldier: Soldier): Finish | undefined {
  return getLiveFinishes(testData.finishes).find((finish) => finish.bib === soldier.bib)
}

function elapsedSeconds(finish: Finish | undefined, wave: StartWave | null): number | null {
  if (!finish || !wave) return null
  return Math.floor((finish.finishedAt - wave.startedAt) / MILLISECONDS_PER_SECOND)
}

function buildSoldierReport(testData: TestData, soldier: Soldier, team: Team | undefined): SoldierReport {
  const wave = findWaveOfSoldier(testData.waves, soldier, testData.teams)
  const finish = findFinish(testData, soldier)
  const runSeconds = elapsedSeconds(finish, wave)
  const score = scoreSoldier(testData.test, soldier, runSeconds)
  if (finish && !wave) score.status = 'toReview'
  return {
    soldier,
    teamName: team?.name ?? '',
    company: team?.company || UNKNOWN_COMPANY,
    runSeconds,
    wave,
    score,
    pushUps: pushUpsStatus(testData.test, soldier),
    pushUpsScore: pushUpsScore(testData.test, soldier),
    finalScore:
      score.grade === 'walking' || score.status === 'toReview'
        ? null
        : finalScore(testData.test, soldier, score.runScore),
    timingIssue: describeTimingIssue(soldier, finish, wave),
  }
}

function describeTimingIssue(soldier: Soldier, finish: Finish | undefined, wave: StartWave | null): string | null {
  if (soldier.bib === null) return 'חסר מספר סיום'
  if (!finish) return 'חסרה שעת סיום'
  if (!wave) return 'יש סיום, חסרה הזנקה'
  return null
}

function compareReports(first: SoldierReport, second: SoldierReport): number {
  return (
    first.company.localeCompare(second.company, 'he') ||
    first.teamName.localeCompare(second.teamName, 'he', { numeric: true }) ||
    first.soldier.name.localeCompare(second.soldier.name, 'he')
  )
}
