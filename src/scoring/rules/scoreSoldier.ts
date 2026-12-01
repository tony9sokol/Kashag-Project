import type { Soldier, Test } from '../../db/schema'
import { rulesOfTest } from './rulesOfTest'
import type { RunRules } from './runRules'
import { findRunScore, gradeRunTime, hasPassedWalking, isWalking } from './runScoring'
import type { SoldierScore } from '../types'

export function scoreSoldier(test: Test, soldier: Soldier, runSeconds: number | null): SoldierScore {
  const rules = rulesOfTest(test)
  if (runSeconds === null) return { runScore: null, grade: 'missing', status: 'missingResults' }
  if (runSeconds < test.minRunSeconds) return { runScore: null, grade: 'missing', status: 'toReview' }
  if (isWalking(rules, soldier.limitedFitnessLevel, runSeconds)) return scoreWalking(rules, runSeconds)
  return scoreRunning(rules, soldier, runSeconds)
}

function scoreWalking(rules: RunRules, runSeconds: number): SoldierScore {
  return { runScore: null, grade: 'walking', status: hasPassedWalking(rules, runSeconds) ? 'passed' : 'failed' }
}

function scoreRunning(rules: RunRules, soldier: Soldier, runSeconds: number): SoldierScore {
  const grade = gradeRunTime(rules, soldier.gender, runSeconds)
  const runScore = findRunScore(rules.runScoreStepsByGender[soldier.gender], runSeconds)
  return { runScore, grade, status: grade === 'fail' ? 'failed' : 'passed' }
}
