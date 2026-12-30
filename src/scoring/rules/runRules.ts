import type { Gender, LimitedFitnessLevel } from '../../db/schema'

export interface GenderThresholds {
  excellentUpToSeconds: number
  passUpToSeconds: number
  thresholdPassUpToSeconds: number
}

export interface RunScoreStep {
  upToSeconds: number
  score: number
}

// From this many push-ups up, this score. Steps go from the most reps down.
export interface PushUpsScoreStep {
  fromReps: number
  score: number
}

export interface StartGroup {
  id: string
  label: string
}

export interface RunRules {
  thresholdsByGender: Record<Gender, GenderThresholds>
  runScoreStepsByGender: Record<Gender, RunScoreStep[]>
  startGroups: StartGroup[]
  prayingStartGroupId: string
  // Praying men and praying women can also start apart, each in a start of their own.
  prayingStartGroupIdsByGender: Record<Gender, string>
  limitedFitnessStartGroupIds: Partial<Record<LimitedFitnessLevel, string>>
  walkingLimitedFitnessLevel: LimitedFitnessLevel
  // This כ"מ level does not run: the push-up score is the whole final score.
  pushUpsOnlyLimitedFitnessLevel?: LimitedFitnessLevel
  walkingAboveSeconds: number
  walkingPassUpToSeconds: number
  // Fewest push-ups that pass, by gender.
  pushUpsPassFromByGender: Record<Gender, number>
  // Push-up score tables; a gender with no table gets no push-up score yet.
  pushUpsScoreStepsByGender: Partial<Record<Gender, PushUpsScoreStep[]>>
  // Weights of the final score.
  runWeight: number
  pushUpsWeight: number
}

export function clockToSeconds(clockText: string): number {
  const parts = clockText.split(':').map(Number)
  return parts.reduce((total, part) => total * 60 + part, 0)
}

export function buildSteps(entries: Array<[upTo: string, score: number]>): RunScoreStep[] {
  return entries.map(([upTo, score]) => ({ upToSeconds: clockToSeconds(upTo), score }))
}
