import { describe, expect, it } from 'vitest'
import { parseCell } from './strengthCells'

describe('parseCell', () => {
  it('reads times typed with or without a colon', () => {
    expect(parseCell('time', '53')).toBe(53)
    expect(parseCell('time', '105')).toBe(65)
    expect(parseCell('time', '1:05')).toBe(65)
    expect(parseCell('time', '0:58')).toBe(58)
    expect(parseCell('time', '170')).toBe('invalid')
    expect(parseCell('time', '')).toBeNull()
  })

  it('reads repetitions', () => {
    expect(parseCell('reps', '7')).toBe(7)
    expect(parseCell('reps', '7:0')).toBe('invalid')
    expect(parseCell('reps', '999')).toBe('invalid')
  })
})
