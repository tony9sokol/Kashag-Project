import { describe, expect, it } from 'vitest'
import { formatDayMonthYear, formatElapsedTime, toFractionOfDay } from './timeFormatting'

describe('formatElapsedTime', () => {
  it.each([
    [0, '00:00'],
    [59_999, '00:59'],
    [754_000, '12:34'],
    [3_723_000, '1:02:03'],
    [-5000, '00:00'],
  ])('formats %i milliseconds as %s', (elapsedMilliseconds, expected) => {
    expect(formatElapsedTime(elapsedMilliseconds)).toBe(expected)
  })
})

describe('toFractionOfDay', () => {
  it('drops partial seconds', () => {
    expect(toFractionOfDay(43_200_999)).toBe(0.5)
  })
})

describe('formatDayMonthYear', () => {
  it('pads day and month', () => {
    expect(formatDayMonthYear(new Date(2026, 2, 5))).toBe('05.03.2026')
  })
})
