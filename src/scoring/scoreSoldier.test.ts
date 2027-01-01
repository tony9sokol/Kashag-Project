import { describe, expect, it } from 'vitest'
import type { Gender, LimitedFitnessLevel, Soldier, Test } from '../db/schema'
import { ALON_RULES } from './rules/alonRules'
import { clockToSeconds, type RunRules } from './rules/runRules'
import { pushUpsScore, pushUpsStatus } from './pushUps'
import { scoreSoldier } from './rules/scoreSoldier'
import type { Grade } from './types'

const test: Test = {
  id: 'test',
  name: 'test',
  kind: 'alon',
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

  it('scores any run time, with no minimum time that sends it to review', () => {
    expect(scoreSoldier(test, soldierOf('M'), clockToSeconds('9:59')).status).toBe('passed')
    expect(scoreSoldier(test, soldierOf('M'), clockToSeconds('2:00')).status).toBe('passed')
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

  it('scores by the current tables, not an older copy saved on the test', () => {
    // A test made by an older version of the app has no women's push-up table.
    const olderRules: RunRules = {
      ...ALON_RULES,
      pushUpsScoreStepsByGender: { M: ALON_RULES.pushUpsScoreStepsByGender.M },
      thresholdsByGender: {
        ...ALON_RULES.thresholdsByGender,
        M: { ...ALON_RULES.thresholdsByGender.M, thresholdPassUpToSeconds: clockToSeconds('16:30') },
      },
    }
    const olderTest = { ...test, rules: olderRules }
    expect(scoreSoldier(olderTest, soldierOf('M'), clockToSeconds('16:15')).status).toBe('passed')
    expect(scoreSoldier(olderTest, soldierOf('M'), clockToSeconds('16:16')).status).toBe('failed')
    expect(pushUpsScore(olderTest, { ...soldierOf('F'), pushUps: 3 })).toBe(50)
  })

  it('passes staff from score 50 in an opening test, 60 in middle and final tests', () => {
    const opening: Test = { ...test, stage: 'start' }
    expect(scoreSoldier(opening, soldierOf('M'), clockToSeconds('17:10'))).toMatchObject({
      grade: 'pass',
      runScore: 50,
    })
    expect(scoreSoldier(opening, soldierOf('M'), clockToSeconds('17:11')).status).toBe('failed')
    // The sheet's עובר סף band (scores 50-59) fails in a middle or final test.
    expect(scoreSoldier(test, soldierOf('M'), clockToSeconds('16:29'))).toMatchObject({
      runScore: 57,
      status: 'failed',
    })
    expect(scoreSoldier(test, soldierOf('M'), clockToSeconds('17:10')).status).toBe('failed')
    expect(scoreSoldier(test, soldierOf('F'), clockToSeconds('20:00')).status).toBe('passed')
    expect(scoreSoldier(test, soldierOf('F'), clockToSeconds('20:01')).status).toBe('failed')
    expect(scoreSoldier(opening, soldierOf('F'), clockToSeconds('21:20')).grade).toBe('pass')
    expect(pushUpsStatus(opening, { ...soldierOf('M'), pushUps: 12 })).toBe('passed')
    expect(pushUpsStatus(opening, { ...soldierOf('M'), pushUps: 11 })).toBe('failed')
    expect(pushUpsStatus(opening, { ...soldierOf('F'), pushUps: 3 })).toBe('passed')
    expect(pushUpsStatus(opening, { ...soldierOf('F'), pushUps: 2 })).toBe('failed')
    expect(pushUpsStatus(test, { ...soldierOf('M'), pushUps: 15 })).toBe('failed')
    expect(pushUpsStatus(test, { ...soldierOf('F'), pushUps: 5 })).toBe('failed')
  })

  it('scores כ"מ 2 by push-ups alone, with or without a run', () => {
    const limited = (gender: Gender, pushUps: number | null) => ({ ...soldierOf(gender, 2), pushUps })
    expect(scoreSoldier(test, limited('F', 10), null)).toEqual({
      runScore: null,
      grade: 'pushUpsOnly',
      status: 'passed',
    })
    expect(scoreSoldier(test, limited('M', 15), clockToSeconds('14:00')).status).toBe('failed')
    expect(scoreSoldier(test, limited('M', 16), null).status).toBe('passed')
    expect(scoreSoldier(test, limited('M', null), null).status).toBe('pending')
  })
})

describe('כ"מ 0 and כ"מ 3', () => {
  it('scores כ"מ 0 by the run alone, with no push-ups, never as מצטיין', async () => {
    const { finalScore, isExcellentFinal } = await import('./pushUps')
    const runner = soldierOf('M', 0)
    const score = scoreSoldier(test, runner, 700)
    expect(score).toMatchObject({ grade: 'excellent', status: 'passed' })
    expect(pushUpsStatus(test, runner)).toBe('exempt')
    expect(finalScore(test, runner, score.runScore)).toBe(score.runScore)
    expect(isExcellentFinal(100, runner)).toBe(false)
    expect(isExcellentFinal(100, soldierOf('M'))).toBe(true)
  })

  it('does not test כ"מ 3: no run and no push-ups', () => {
    const notTested = soldierOf('F', 3)
    expect(scoreSoldier(test, notTested, null)).toEqual({ runScore: null, grade: 'exempt', status: 'exempt' })
    expect(pushUpsStatus(test, notTested)).toBe('exempt')
  })
})

describe('כ"מ 1 in the final test', () => {
  const final = { ...test, name: 'כש"ג סוף אלון' }
  it('passes or fails by the push-ups alone, with no walk', () => {
    const walker = { ...soldierOf('M', 1), pushUps: 30 }
    expect(scoreSoldier(final, walker, null)).toMatchObject({ grade: 'pushUpsOnly', status: 'passed' })
    expect(scoreSoldier(final, { ...walker, pushUps: 5 }, null)).toMatchObject({
      grade: 'pushUpsOnly',
      status: 'failed',
    })
    expect(scoreSoldier(final, { ...walker, isPushUpsExempt: true }, null)).toMatchObject({ grade: 'exempt' })
  })

  it('keeps the walk in a middle test, and a walk already timed in the final', () => {
    const walker = { ...soldierOf('M', 1), pushUps: 30 }
    expect(scoreSoldier({ ...test, name: 'כשג אמצע ארז' }, walker, null)).toMatchObject({ grade: 'missing' })
    expect(scoreSoldier(final, walker, 3000)).toMatchObject({ grade: 'walking' })
  })
})
