import type { Test } from '../../db/schema'
import { finalOutcome } from '../../export/resultsColumns'
import { testStageOf } from '../../scoring/combat/scoreCombat'
import { isExcellentFinal } from '../../scoring/pushUps'
import { OPENING_PASS_SCORE } from '../../scoring/rules/rulesOfTest'
import type { SoldierReport } from '../../scoring/soldierReports'

const STAFF_PASS_SCORE = 60

export type ScoreTone = 'excellent' | 'pass' | 'fail'

// A soldier who failed a part is red, whatever the weighted score.
export function findScoreTone(score: number, report: SoldierReport, test: Test): ScoreTone {
  const { combat, soldier } = report
  if (finalOutcome(report) === 'failed') return 'fail'
  if (isExcellentFinal(score, soldier)) return 'excellent'
  const staffPassScore = testStageOf(test) === 'start' ? OPENING_PASS_SCORE : STAFF_PASS_SCORE
  return score >= (combat ? combat.track.thresholdScore : staffPassScore) ? 'pass' : 'fail'
}
