import { describe, expect, it } from 'vitest'
import type { Soldier, Test } from '../db/schema'
import { parsePushUps, pushUpsStatus } from './pushUps'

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
