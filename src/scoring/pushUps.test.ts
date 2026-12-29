import { describe, expect, it } from 'vitest'
import type { Soldier, Test } from '../db/schema'
import { finalScore, isExcellentFinal, parsePushUps, pushUpsScore, pushUpsStatus } from './pushUps'

const TEST = { id: 't', name: 'כש"ג', createdAt: 0 } as Test

function soldier(extra: Partial<Soldier>): Soldier {
  return {
    id: 's',
    testId: 't',
    bib: 1,
    name: 'דנה',
    teamId: 'x',
    gender: 'M',
    isPraying: false,
    limitedFitnessLevel: null,
    updatedAt: 0,
    ...extra,
  }
}

describe('pushUpsStatus', () => {
  it('passes from 16 for men and 6 for women', () => {
    expect(pushUpsStatus(TEST, soldier({ pushUps: 15 }))).toBe('failed')
    expect(pushUpsStatus(TEST, soldier({ pushUps: 16 }))).toBe('passed')
    expect(pushUpsStatus(TEST, soldier({ gender: 'F', pushUps: 5 }))).toBe('failed')
    expect(pushUpsStatus(TEST, soldier({ gender: 'F', pushUps: 6 }))).toBe('passed')
  })

  it('tells missing apart from zero, and exempt wins', () => {
    expect(pushUpsStatus(TEST, soldier({}))).toBe('missing')
    expect(pushUpsStatus(TEST, soldier({ pushUps: 0 }))).toBe('failed')
    expect(pushUpsStatus(TEST, soldier({ pushUps: 30, isPushUpsExempt: true }))).toBe('exempt')
  })
})

describe('parsePushUps', () => {
  it('reads whole numbers and clears on empty', () => {
    expect(parsePushUps(' 23 ')).toBe(23)
    expect(parsePushUps('')).toBeNull()
    expect(parsePushUps('2.5')).toBe('invalid')
    expect(parsePushUps('999')).toBe('invalid')
  })
})

describe('pushUpsScore', () => {
  it('follows the staff table', () => {
    const scores = [0, 10, 11, 12, 13, 15, 16, 19, 20, 22, 25, 26, 28, 30, 32, 35, 36, 50].map((reps) =>
      pushUpsScore(TEST, soldier({ pushUps: reps })),
    )
    expect(scores).toEqual([0, 0, 40, 50, 55, 55, 60, 65, 70, 75, 75, 80, 85, 90, 95, 95, 100, 100])
  })

  it('follows the table for women', () => {
    const scores = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 13, 15, 18, 20, 24, 25, 29, 30, 50].map((reps) =>
      pushUpsScore(TEST, soldier({ gender: 'F', pushUps: reps })),
    )
    expect(scores).toEqual([0, 0, 40, 50, 55, 55, 60, 65, 70, 70, 75, 80, 85, 90, 90, 95, 95, 100, 100])
  })

  it('has no score without a count or when exempt', () => {
    expect(pushUpsScore(TEST, soldier({}))).toBeNull()
    expect(pushUpsScore(TEST, soldier({ pushUps: 20, isPushUpsExempt: true }))).toBeNull()
  })
})

describe('finalScore', () => {
  it('weighs the run 70% and push-ups 30%, rounded', () => {
    expect(finalScore(TEST, soldier({ pushUps: 20 }), 85)).toBe(81)
    expect(finalScore(TEST, soldier({ pushUps: 36 }), 100)).toBe(100)
  })

  it('waits for both parts, and uses the run alone when exempt', () => {
    expect(finalScore(TEST, soldier({}), 85)).toBeNull()
    expect(finalScore(TEST, soldier({ pushUps: 20 }), null)).toBeNull()
    expect(finalScore(TEST, soldier({ isPushUpsExempt: true }), 85)).toBe(85)
  })
})

describe('isExcellentFinal', () => {
  it('is 95 and above, and never for limited fitness', () => {
    expect(isExcellentFinal(95, soldier({}))).toBe(true)
    expect(isExcellentFinal(94, soldier({}))).toBe(false)
    expect(isExcellentFinal(100, soldier({ limitedFitnessLevel: 2 }))).toBe(false)
    expect(isExcellentFinal(100, soldier({ limitedFitnessLevel: 1 }))).toBe(false)
  })
})
