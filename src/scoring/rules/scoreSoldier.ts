import type { Soldier, Test } from '../../db/schema'
import { isExemptFromPushUps, pushUpsStatus } from '../pushUps'
import { rulesOfTest } from './rulesOfTest'
import type { RunRules } from './runRules'
import { findRunScore, gradeRunTime, hasPassedWalking, isWalking } from './runScoring'
import type { SoldierScore } from '../types'

export function scoreSoldier(test: Test, soldier: Soldier, runSeconds: number | null): SoldierScore {
  const rules = rulesOfTest(test)
  if (isPushUpsOnly(rules, soldier) || isUnwalkedFinal(test, soldier, runSeconds))
    return isExemptFromPushUps(soldier)
      ? { runScore: null, grade: 'exempt', status: 'exempt' }
      : scorePushUpsOnly(test, soldier)
  if (runSeconds === null) return { runScore: null, grade: 'missing', status: 'missingResults' }
  if (isWalking(rules, soldier.limitedFitnessLevel, runSeconds)) return scoreWalking(rules, runSeconds)
  return scoreRunning(rules, soldier, runSeconds)
}

// The final test (its name says סוף) has no walk: a כ"מ 1 passes or fails by the push-ups
// alone, like כ"מ 2, and 1+0 is exempt like 2+0. A walk already timed still counts.
export function isFinalTest(test: Pick<Test, 'name'>): boolean {
  return test.name.includes('סוף')
}

function isUnwalkedFinal(test: Test, soldier: Soldier, runSeconds: number | null): boolean {
  return runSeconds === null && soldier.limitedFitnessLevel === 1 && isFinalTest(test)
}

export function isPushUpsOnly(rules: RunRules, soldier: Soldier): boolean {
  // כ"מ 3 is not tested at all: like 2+0, neither run nor push-ups.
  if (soldier.limitedFitnessLevel === 3) return true
  return soldier.limitedFitnessLevel !== null && soldier.limitedFitnessLevel === rules.pushUpsOnlyLimitedFitnessLevel
}

// כ"מ 2 does not run, so the push-ups decide (כ"מ 2+0, exempt from them too, does nothing), against the same pass mark as everyone.
function scorePushUpsOnly(test: Test, soldier: Soldier): SoldierScore {
  const pushUps = pushUpsStatus(test, soldier)
  const status = pushUps === 'passed' ? 'passed' : pushUps === 'failed' ? 'failed' : 'pending'
  return { runScore: null, grade: 'pushUpsOnly', status }
}

function scoreWalking(rules: RunRules, runSeconds: number): SoldierScore {
  return { runScore: null, grade: 'walking', status: hasPassedWalking(rules, runSeconds) ? 'passed' : 'failed' }
}

function scoreRunning(rules: RunRules, soldier: Soldier, runSeconds: number): SoldierScore {
  const grade = gradeRunTime(rules, soldier.gender, runSeconds)
  const runScore = findRunScore(rules.runScoreStepsByGender[soldier.gender], runSeconds)
  return { runScore, grade, status: grade === 'fail' ? 'failed' : 'passed' }
}
