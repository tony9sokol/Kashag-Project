import { describe, expect, it } from 'vitest'
import { isKnownLimitedFitnessText, isPushUpsExemptText, parseLimitedFitnessLevel } from './soldierValidation'

describe('כ"מ in a list', () => {
  it('reads every level of the table: 0, 1, 2, 3, 1+0 and 2+0', () => {
    expect(['0', '1', '2', '3', 'כ"מ 0', 'כ״מ 3'].map(parseLimitedFitnessLevel)).toEqual([0, 1, 2, 3, 0, 3])
    expect(parseLimitedFitnessLevel('1+0')).toBe(1)
    expect(isPushUpsExemptText('2+0')).toBe(true)
    expect(isPushUpsExemptText('0')).toBe(false)
    expect(['', '0', '3', '1+0', '2+0'].every(isKnownLimitedFitnessText)).toBe(true)
  })

  it('knows no 0+0, 3+0 or 4', () => {
    expect(['0+0', '3+0', '4'].some(isKnownLimitedFitnessText)).toBe(false)
  })
})
