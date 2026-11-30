import { describe, expect, it } from 'vitest'
import type { Measurement } from '../measurement/measurement'
import { buildExportFileName, buildResultsSheets } from './resultsWorkbook'

const firstStartTime = new Date(2026, 10, 30, 8, 0, 0).getTime()

const measurement: Measurement = {
  groupStartTimes: { second: firstStartTime + 60_000, first: firstStartTime },
  finishTimes: [firstStartTime + 754_000, firstStartTime + 800_500],
  countdown: null,
  hasEnded: true,
}

describe('buildResultsSheets', () => {
  const [finishesSheet, startsSheet] = buildResultsSheets(measurement)

  it('lists every finish with its number and time since the first start', () => {
    expect(finishesSheet.rows).toHaveLength(3)
    expect(finishesSheet.rows[1][0]).toMatchObject({ value: 1 })
    expect(finishesSheet.rows[1][1]).toMatchObject({ value: 754 / 86400, format: '[h]:mm:ss' })
    expect(finishesSheet.rows[2][1]).toMatchObject({ value: 800 / 86400 })
  })

  it('lists group starts in start order with their offset', () => {
    expect(startsSheet.rows.slice(1).map((row) => row[0])).toEqual([
      expect.objectContaining({ value: 'first' }),
      expect.objectContaining({ value: 'second' }),
    ])
    expect(startsSheet.rows[2][1]).toMatchObject({ value: 60 / 86400 })
    expect(startsSheet.rows[1][2]).toMatchObject({ value: 8 / 24 })
  })
})

describe('buildExportFileName', () => {
  it('uses the date of the first start', () => {
    expect(buildExportFileName(measurement, 0)).toBe('תוצאות ריצה 30.11.2026.xlsx')
  })
})
