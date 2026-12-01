import { describe, expect, it } from 'vitest'
import type { Gender } from '../db/schema'
import { ALON_RULES } from './rules/alonRules'
import { clockToSeconds } from './rules/runRules'
import { findRunScore, gradeRunTime, isWalking } from './runScoring'

function scoreAt(gender: Gender, clock: string): number {
  return findRunScore(ALON_RULES.runScoreStepsByGender[gender], clockToSeconds(clock))
}

describe('findRunScore follows the sheet step table', () => {
  it.each<[Gender, string, number]>([
    ['M', '10:00', 100],
    ['M', '12:30', 100],
    ['M', '12:31', 99],
    ['M', '12:36', 99],
    ['M', '12:37', 98],
    ['M', '16:15', 60],
    ['M', '17:10', 50],
    ['M', '17:11', 0],
    ['M', '50:00', 0],
    ['F', '14:40', 100],
    ['F', '14:41', 99],
    ['F', '20:00', 60],
    ['F', '21:20', 50],
    ['F', '21:21', 0],
  ])('%s at %s scores %i', (gender, clock, expected) => {
    expect(scoreAt(gender, clock)).toBe(expected)
  })

  it('has a score for every second from 0 to 50:00', () => {
    for (const gender of ['M', 'F'] as const) {
      const steps = ALON_RULES.runScoreStepsByGender[gender]
      expect(steps.every((step, index) => index === 0 || step.upToSeconds > steps[index - 1].upToSeconds)).toBe(true)
      expect(steps[steps.length - 1].upToSeconds).toBe(clockToSeconds('50:00'))
    }
  })
})

describe('gradeRunTime follows the sheet thresholds', () => {
  it.each<[Gender, string, string]>([
    ['M', '12:30', 'excellent'],
    ['M', '12:31', 'pass'],
    ['M', '16:15', 'pass'],
    ['M', '16:16', 'thresholdPass'],
    ['M', '17:10', 'thresholdPass'],
    ['M', '17:11', 'fail'],
    ['F', '14:40', 'excellent'],
    ['F', '14:41', 'pass'],
    ['F', '20:00', 'pass'],
    ['F', '20:01', 'thresholdPass'],
    ['F', '21:20', 'thresholdPass'],
    ['F', '21:21', 'fail'],
  ])('%s at %s is %s', (gender, clock, expected) => {
    expect(gradeRunTime(ALON_RULES, gender, clockToSeconds(clock))).toBe(expected)
  })
})

describe('isWalking', () => {
  it('walks with the walking mark or above 50:00', () => {
    expect(isWalking(ALON_RULES, 'כ"מ 1', clockToSeconds('20:00'))).toBe(true)
    expect(isWalking(ALON_RULES, null, clockToSeconds('50:00'))).toBe(false)
    expect(isWalking(ALON_RULES, null, clockToSeconds('50:01'))).toBe(true)
    expect(isWalking(ALON_RULES, 'מתפלל', clockToSeconds('20:00'))).toBe(false)
  })
})
