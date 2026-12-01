import { describe, expect, it } from 'vitest'
import type { Gender, LimitedFitnessLevel, Soldier, Test } from '../db/schema'
import { ALON_RULES } from './rules/alonRules'
import { clockToSeconds, type RunRules } from './rules/runRules'
import { scoreSoldier } from './scoreSoldier'
import type { Grade } from './types'

const test: Test = {
  id: 'test',
  name: 'test',
  kind: 'alon',
  minRunSeconds: ALON_RULES.minimumRunSeconds,
  rules: ALON_RULES,
  status: 'open',
  createdAt: 0,
  timerDeviceId: null,
  timerEndedAt: null,
}

function soldierOf(gender: Gender, limitedFitnessLevel: LimitedFitnessLevel | null = null): Soldier {
  return {
    id: 'soldier',
    testId: 'test',
    bib: 1,
    name: 'Dana',
    teamId: 'team',
    gender,
    isPraying: false,
    limitedFitnessLevel,
    updatedAt: 0,
  }
}

const SHEET_CASES: Array<
  [gender: Gender, limitedFitnessLevel: LimitedFitnessLevel | null, runSeconds: number, grade: Grade, score: number]
> = [
  ['M', null, 887, 'pass', 75],
  ['M', null, 934, 'pass', 67],
  ['M', null, 973, 'pass', 60],
  ['M', null, 989, 'thresholdPass', 57],
  ['M', null, 1016, 'thresholdPass', 52],
  ['F', null, 1032, 'pass', 81],
  ['F', null, 1039, 'pass', 80],
]

describe('scoreSoldier matches the results the old sheet calculated', () => {
  it.each(SHEET_CASES)(
    '%s %s at %i seconds is %s with score %i',
    (gender, limitedFitnessLevel, runSeconds, grade, score) => {
      expect(scoreSoldier(test, soldierOf(gender, limitedFitnessLevel), runSeconds)).toEqual({
        runScore: score,
        grade,
        status: 'passed',
      })
    },
  )
})

describe('scoreSoldier statuses', () => {
  it('has no time without a run', () => {
    expect(scoreSoldier(test, soldierOf('M'), null)).toEqual({
      runScore: null,
      grade: 'missing',
      status: 'missingResults',
    })
  })

  it('sends a run below the minimum run time to review', () => {
    expect(scoreSoldier(test, soldierOf('M'), clockToSeconds('9:59')).status).toBe('toReview')
    expect(scoreSoldier(test, soldierOf('M'), clockToSeconds('10:00')).status).toBe('passed')
  })

  it('fails a run slower than the threshold pass time', () => {
    expect(scoreSoldier(test, soldierOf('M'), clockToSeconds('17:11'))).toEqual({
      runScore: 0,
      grade: 'fail',
      status: 'failed',
    })
  })

  it('scores walking against the walking pass time', () => {
    expect(scoreSoldier(test, soldierOf('F', 1), clockToSeconds('1:06:00'))).toEqual({
      runScore: null,
      grade: 'walking',
      status: 'passed',
    })
    expect(scoreSoldier(test, soldierOf('M'), clockToSeconds('1:06:01')).status).toBe('failed')
  })

  it('uses the rules stored on the test', () => {
    const stricterRules: RunRules = {
      ...ALON_RULES,
      thresholdsByGender: {
        ...ALON_RULES.thresholdsByGender,
        M: { ...ALON_RULES.thresholdsByGender.M, thresholdPassUpToSeconds: clockToSeconds('16:30') },
      },
    }
    const stricterTest = { ...test, rules: stricterRules }
    expect(scoreSoldier(stricterTest, soldierOf('M'), clockToSeconds('16:45')).status).toBe('failed')
    expect(scoreSoldier(test, soldierOf('M'), clockToSeconds('16:45')).status).toBe('passed')
  })
})
