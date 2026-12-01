import type { Gender } from '../../db/schema'

export interface GenderThresholds {
  excellentUpToSeconds: number
  passUpToSeconds: number
  thresholdPassUpToSeconds: number
}

export interface RunScoreStep {
  upToSeconds: number
  score: number
}

export interface StartGroupMark {
  value: string
  label: string
}

export interface RunRules {
  thresholdsByGender: Record<Gender, GenderThresholds>
  runScoreStepsByGender: Record<Gender, RunScoreStep[]>
  startGroupMarks: StartGroupMark[]
  walkingMark: string
  walkingAboveSeconds: number
  walkingPassUpToSeconds: number
  minimumRunSeconds: number
}

export function clockToSeconds(clockText: string): number {
  const parts = clockText.split(':').map(Number)
  return parts.reduce((total, part) => total * 60 + part, 0)
}

export function buildSteps(entries: Array<[upTo: string, score: number]>): RunScoreStep[] {
  return entries.map(([upTo, score]) => ({ upToSeconds: clockToSeconds(upTo), score }))
}
