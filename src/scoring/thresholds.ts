import type { Grade } from './types'

export interface Threshold {
  pass: number
  excellent: number
}

export function gradeLowerIsBetter(threshold: Threshold, value: number | null): Grade {
  if (value === null) return 'missing'
  if (value <= threshold.excellent) return 'excellent'
  return value <= threshold.pass ? 'pass' : 'fail'
}

export function gradeHigherIsBetter(threshold: Threshold, value: number | null): Grade {
  if (value === null) return 'missing'
  if (value >= threshold.excellent) return 'excellent'
  return value >= threshold.pass ? 'pass' : 'fail'
}
