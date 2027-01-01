import type { Finish, Soldier, StartWave, Team, TestData } from '../db/schema'
import { findWaveOfSoldier, getLiveFinishes } from '../db/timerSelectors'
import { buildCombatReport, type CombatReport } from './combat/scoreCombat'
import { finalScore, pushUpsScore, pushUpsStatus, type PushUpsStatus } from './pushUps'
import { scoreSoldier } from './rules/scoreSoldier'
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
  // Weighted score (staff: run and push-ups; combat: five exercises); null for walking or
  // while a part is missing.
  finalScore: number | null
  // Set for a combat soldier (by role or battalion): their track and exercises.
  combat: CombatReport | null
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
  let score = scoreSoldier(testData.test, soldier, runSeconds)
  if (finish && !wave) score.status = 'toReview'
  const isPushUpsOnly = score.grade === 'pushUpsOnly' || score.grade === 'exempt'
  const combat =
    score.grade === 'walking' || isPushUpsOnly ? null : buildCombatReport(testData.test, soldier, runSeconds)
  if (combat && runSeconds !== null && score.status !== 'toReview') score = scoreOfCombat(combat)
  return {
    soldier,
    teamName: team?.name ?? '',
    company: team?.company || UNKNOWN_COMPANY,
    runSeconds,
    wave,
    score,
    pushUps: pushUpsStatus(testData.test, soldier),
    pushUpsScore: pushUpsScore(testData.test, soldier),
    // כ"מ 2 and a passed walk: the push-ups are the whole final score. A failed walk fails the test.
    finalScore:
      isPushUpsOnly || (score.grade === 'walking' && score.status === 'passed')
        ? pushUpsScore(testData.test, soldier)
        : score.grade === 'walking' || score.status === 'toReview'
          ? null
          : combat
            ? combat.finalScore
            : finalScore(testData.test, soldier, score.runScore),
    combat,
    timingIssue: isPushUpsOnly ? null : describeTimingIssue(soldier, finish, wave),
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

// A combat soldier's result: the run scored by their track's table, and passed or failed
// only once every exercise is in.
function scoreOfCombat(combat: CombatReport): SoldierScore {
  const grade = combat.outcome === 'passed' ? 'pass' : combat.outcome === 'failed' ? 'fail' : 'pending'
  return { runScore: combat.scores.run, grade, status: combat.outcome ?? 'pending' }
}

// The weighted score so far: with only the run or only the push-ups in, that part is the whole
// score, so a station can see where a soldier stands before the other part.
export function currentScore({ combat, finalScore, pushUps, pushUpsScore, score }: SoldierReport): number | null {
  if (combat) return combat.finalScore
  if (finalScore !== null) return finalScore
  if (pushUps === 'passed' || pushUps === 'failed') return pushUpsScore
  return score.runScore
}
