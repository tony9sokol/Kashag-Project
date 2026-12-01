import type { Soldier, Test } from '../db/schema'
import { gradeScore, scoreRun } from './alon'
import { ALON_CONFIG } from './alonConfig'
import type { Grade, SoldierScore, ThresholdStatus } from './types'

export function scoreSoldier(test: Test, soldier: Soldier, runSeconds: number | null): SoldierScore {
  const runScore = scoreRun(ALON_CONFIG, soldier.gender, runSeconds)
  const grade = gradeScore(ALON_CONFIG, runScore)
  return { runScore, grade, status: decideStatus(test, runSeconds, grade) }
}

function decideStatus(test: Test, runSeconds: number | null, grade: Grade): ThresholdStatus {
  if (runSeconds === null) return 'missingResults'
  if (runSeconds < test.minRunSeconds) return 'toReview'
  return grade === 'fail' ? 'failed' : 'passed'
}
