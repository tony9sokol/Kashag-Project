import type { Gender, LimitedFitnessLevel } from '../../db/schema'
import type { RunRules, RunScoreStep } from './runRules'
import type { Grade } from '../types'

export const SCORE_AFTER_LAST_STEP = 0

export function findRunScore(steps: RunScoreStep[], runSeconds: number): number {
  return steps.find((step) => runSeconds <= step.upToSeconds)?.score ?? SCORE_AFTER_LAST_STEP
}

export function isWalking(
  rules: RunRules,
  limitedFitnessLevel: LimitedFitnessLevel | null,
  runSeconds: number,
): boolean {
  return limitedFitnessLevel === rules.walkingLimitedFitnessLevel || runSeconds > rules.walkingAboveSeconds
}

export function gradeRunTime(rules: RunRules, gender: Gender, runSeconds: number): Grade {
  const thresholds = rules.thresholdsByGender[gender]
  if (runSeconds <= thresholds.excellentUpToSeconds) return 'excellent'
  if (runSeconds <= thresholds.passUpToSeconds) return 'pass'
  return runSeconds <= thresholds.thresholdPassUpToSeconds ? 'thresholdPass' : 'fail'
}

export function hasPassedWalking(rules: RunRules, runSeconds: number): boolean {
  return runSeconds <= rules.walkingPassUpToSeconds
}
