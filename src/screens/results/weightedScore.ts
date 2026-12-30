import type { Test } from '../../db/schema'
import { testStageOf } from '../../scoring/combat/scoreCombat'
import { isExcellentFinal } from '../../scoring/pushUps'
import { OPENING_PASS_SCORE } from '../../scoring/rules/rulesOfTest'
import type { SoldierReport } from '../../scoring/soldierReports'

const STAFF_PASS_SCORE = 60

export type ScoreTone = 'excellent' | 'pass' | 'fail'

// The weighted score so far: with only the run or only the push-ups in, that part is the whole
// score, so a station can see where a soldier stands before the other part.
export function findCurrentScore(report: SoldierReport): number | null {
  const { combat, finalScore, pushUps, pushUpsScore, score } = report
  if (combat) return combat.finalScore
  if (finalScore !== null) return finalScore
  if (pushUps === 'passed' || pushUps === 'failed') return pushUpsScore
  return score.runScore
}

export function findScoreTone(score: number, { combat, soldier }: SoldierReport, test: Test): ScoreTone {
  if (isExcellentFinal(score, soldier)) return 'excellent'
  const staffPassScore = testStageOf(test) === 'start' ? OPENING_PASS_SCORE : STAFF_PASS_SCORE
  return score >= (combat ? combat.track.thresholdScore : staffPassScore) ? 'pass' : 'fail'
}
