import type { Gender } from '../db/schema'
import type { AlonConfig, ScorePoint } from './alonConfig'
import type { Grade } from './types'

const SCORE_DECIMAL_FACTOR = 10

export function interpolateScore(table: ScorePoint[], value: number): number {
  const points = [...table].sort((first, second) => first.value - second.value)
  if (value <= points[0].value) return points[0].score
  const upperIndex = points.findIndex((point) => point.value >= value)
  if (upperIndex === -1) return points[points.length - 1].score
  return interpolateBetween(points[upperIndex - 1], points[upperIndex], value)
}

export function scoreRun(config: AlonConfig, gender: Gender, runSeconds: number | null): number | null {
  return runSeconds === null ? null : interpolateScore(config.tablesByGender[gender].runSecondsToScore, runSeconds)
}

export function scorePushups(config: AlonConfig, gender: Gender, pushups: number | null): number | null {
  return pushups === null ? null : interpolateScore(config.tablesByGender[gender].pushupsToScore, pushups)
}

export function calculateFinalScore(
  config: AlonConfig,
  runScore: number | null,
  pushupsScore: number | null,
): number | null {
  if (runScore === null || pushupsScore === null) return null
  const weightedSum = runScore * config.runWeight + pushupsScore * config.pushupsWeight
  return Math.round(weightedSum * SCORE_DECIMAL_FACTOR) / SCORE_DECIMAL_FACTOR
}

export function gradeScore(config: AlonConfig, score: number | null): Grade {
  if (score === null) return 'missing'
  if (score >= config.excellentScore) return 'excellent'
  return score >= config.passingScore ? 'pass' : 'fail'
}

function interpolateBetween(lower: ScorePoint, upper: ScorePoint, value: number): number {
  if (upper.value === lower.value) return upper.score
  const position = (value - lower.value) / (upper.value - lower.value)
  return lower.score + position * (upper.score - lower.score)
}
