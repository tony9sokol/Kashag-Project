import type { Soldier, Test } from '../db/schema'
import { rulesOfSoldier } from './rules/rulesOfSoldier'

export type PushUpsStatus = 'missing' | 'exempt' | 'passed' | 'failed'

export const MAXIMUM_PUSH_UPS = 150

// A final (weighted) score from this is מצטיין, in the app and in the Excel.
export const EXCELLENT_FINAL_SCORE = 95

// One with limited fitness (כ"מ) is never מצטיין, whatever the score.
// No push-ups: exempt by a station or the list (1+0, 2+0), or כ"מ 0 (only runs) and כ"מ 3
// (not tested).
export function isExemptFromPushUps(soldier: Pick<Soldier, 'isPushUpsExempt' | 'limitedFitnessLevel'>): boolean {
  return Boolean(soldier.isPushUpsExempt) || soldier.limitedFitnessLevel === 0 || soldier.limitedFitnessLevel === 3
}

export function isExcellentFinal(finalScore: number | null, soldier: Pick<Soldier, 'limitedFitnessLevel'>): boolean {
  return (
    finalScore !== null &&
    finalScore >= EXCELLENT_FINAL_SCORE &&
    (soldier.limitedFitnessLevel === null || soldier.limitedFitnessLevel === undefined)
  )
}

export function pushUpsStatus(test: Test, soldier: Soldier): PushUpsStatus {
  if (isExemptFromPushUps(soldier)) return 'exempt'
  if (soldier.pushUps === null || soldier.pushUps === undefined) return 'missing'
  return soldier.pushUps >= rulesOfSoldier(test, soldier).pushUpsPassFromByGender[soldier.gender] ? 'passed' : 'failed'
}

// The push-up score from the soldier's table, or null with no count or no table yet.
export function pushUpsScore(test: Test, soldier: Soldier): number | null {
  if (isExemptFromPushUps(soldier) || soldier.pushUps === null || soldier.pushUps === undefined) return null
  const steps = rulesOfSoldier(test, soldier).pushUpsScoreStepsByGender[soldier.gender]
  if (!steps) return null
  return steps.find((step) => soldier.pushUps! >= step.fromReps)?.score ?? 0
}

// 70% run and 30% push-ups, rounded. Exempt from push-ups: the run score alone.
export function finalScore(test: Test, soldier: Soldier, runScore: number | null): number | null {
  if (runScore === null) return null
  if (isExemptFromPushUps(soldier)) return runScore
  const strength = pushUpsScore(test, soldier)
  if (strength === null) return null
  const rules = rulesOfSoldier(test, soldier)
  return Math.round(runScore * rules.runWeight + strength * rules.pushUpsWeight)
}

// Reads what was typed: a whole number from 0 up, or nothing to clear it.
export function parsePushUps(text: string): number | null | 'invalid' {
  const trimmed = text.trim()
  if (trimmed === '') return null
  if (!/^\d+$/.test(trimmed)) return 'invalid'
  const count = Number(trimmed)
  return count > MAXIMUM_PUSH_UPS ? 'invalid' : count
}
