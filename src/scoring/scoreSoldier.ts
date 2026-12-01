import type { EnteredStation, Soldier, Test } from '../db/schema'
import { calculateFinalScore, gradeScore, scorePushups, scoreRun } from './alon'
import { ALON_CONFIG } from './alonConfig'
import { findTrackProfile, gradeStation } from './tracks'
import type { Grade, Results, SoldierScore, Station, ThresholdStatus } from './types'

const TRACK_STATIONS: Station[] = ['run', 'sprint', 'pullups', 'st4', 'trapbar']

export function scoreSoldier(test: Test, soldier: Soldier, results: Results, runSeconds: number | null): SoldierScore {
  return test.kind === 'alon'
    ? scoreAlonSoldier(test, soldier, results, runSeconds)
    : scoreTracksSoldier(test, soldier, results, runSeconds)
}

export function gradeEnteredStation(
  test: Test,
  soldier: Soldier,
  station: EnteredStation,
  value: number | null,
): Grade {
  if (test.kind === 'alon') return gradeScore(ALON_CONFIG, scorePushups(ALON_CONFIG, soldier.gender, value))
  const profile = findTrackProfile(soldier.track)
  return profile ? gradeStation(profile, station, value) : 'missing'
}

function scoreAlonSoldier(test: Test, soldier: Soldier, results: Results, runSeconds: number | null): SoldierScore {
  const runScore = scoreRun(ALON_CONFIG, soldier.gender, runSeconds)
  const pushupsScore = scorePushups(ALON_CONFIG, soldier.gender, results.pushups ?? null)
  const finalScore = calculateFinalScore(ALON_CONFIG, runScore, pushupsScore)
  const grades = { run: gradeScore(ALON_CONFIG, runScore), pushups: gradeScore(ALON_CONFIG, pushupsScore) }
  const status = isRunTooFast(test, runSeconds) ? 'toReview' : decideAlonStatus(finalScore)
  return { grades, status, excellentCount: countExcellent(grades), finalScore }
}

function scoreTracksSoldier(test: Test, soldier: Soldier, results: Results, runSeconds: number | null): SoldierScore {
  const profile = findTrackProfile(soldier.track)
  if (!profile) return { grades: {}, status: 'missingResults', excellentCount: 0, finalScore: null }
  const valueOf = (station: Station) => (station === 'run' ? runSeconds : (results[station] ?? null))
  const grades = Object.fromEntries(
    TRACK_STATIONS.map((station) => [station, gradeStation(profile, station, valueOf(station))]),
  )
  const status = isRunTooFast(test, runSeconds) ? 'toReview' : decideTracksStatus(Object.values(grades))
  return { grades, status, excellentCount: countExcellent(grades), finalScore: null }
}

function decideAlonStatus(finalScore: number | null): ThresholdStatus {
  if (finalScore === null) return 'missingResults'
  return finalScore >= ALON_CONFIG.passingScore ? 'passed' : 'failed'
}

function decideTracksStatus(grades: Grade[]): ThresholdStatus {
  if (grades.includes('fail')) return 'failed'
  return grades.includes('missing') ? 'missingResults' : 'passed'
}

function isRunTooFast(test: Test, runSeconds: number | null): boolean {
  return runSeconds !== null && runSeconds < test.minRunSeconds
}

function countExcellent(grades: Partial<Record<Station, Grade>>): number {
  return Object.values(grades).filter((grade) => grade === 'excellent').length
}
