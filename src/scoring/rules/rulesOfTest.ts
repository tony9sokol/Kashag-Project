import type { Gender, Test } from '../../db/schema'
import { testStageOf } from '../combat/scoreCombat'
import { ALON_RULES } from './alonRules'
import type { GenderThresholds, PushUpsScoreStep, RunRules, RunScoreStep } from './runRules'

// The staff pass mark: score 50 in an opening test, 60 in middle and final tests.
export const OPENING_PASS_SCORE = 50

// Always the tables of this version of the app. A test keeps a copy of the rules from when it
// was made, but a phone still running an older version saves an older copy (one test was made
// with no women's push-up table), so the copy is not used for scoring.
export function rulesOfTest(test: Test): RunRules {
  return testStageOf(test) === 'start' ? OPENING_RULES : MIDDLE_AND_FINAL_RULES
}

// In a middle or final test the run passes only from score 60 (16:15 for men, 20:00 for
// women): the sheet's עובר סף band (scores 50-59) fails.
const MIDDLE_AND_FINAL_RULES: RunRules = {
  ...ALON_RULES,
  thresholdsByGender: {
    M: {
      ...ALON_RULES.thresholdsByGender.M,
      thresholdPassUpToSeconds: ALON_RULES.thresholdsByGender.M.passUpToSeconds,
    },
    F: {
      ...ALON_RULES.thresholdsByGender.F,
      thresholdPassUpToSeconds: ALON_RULES.thresholdsByGender.F.passUpToSeconds,
    },
  },
}

// In an opening test a run or push-up count that scores 50 already passes.
const OPENING_RULES: RunRules = {
  ...ALON_RULES,
  thresholdsByGender: {
    M: openingThresholds(ALON_RULES.thresholdsByGender.M, ALON_RULES.runScoreStepsByGender.M),
    F: openingThresholds(ALON_RULES.thresholdsByGender.F, ALON_RULES.runScoreStepsByGender.F),
  },
  pushUpsPassFromByGender: {
    M: openingPushUps('M', ALON_RULES.pushUpsScoreStepsByGender.M),
    F: openingPushUps('F', ALON_RULES.pushUpsScoreStepsByGender.F),
  },
}

function openingThresholds(thresholds: GenderThresholds, steps: RunScoreStep[]): GenderThresholds {
  const passUpToSeconds = Math.max(
    ...steps.filter((step) => step.score >= OPENING_PASS_SCORE).map((s) => s.upToSeconds),
  )
  return { ...thresholds, passUpToSeconds, thresholdPassUpToSeconds: passUpToSeconds }
}

function openingPushUps(gender: Gender, steps: PushUpsScoreStep[] | undefined): number {
  if (!steps) return ALON_RULES.pushUpsPassFromByGender[gender]
  return Math.min(...steps.filter((step) => step.score >= OPENING_PASS_SCORE).map((step) => step.fromReps))
}
