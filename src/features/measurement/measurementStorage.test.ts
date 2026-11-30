import { describe, expect, it } from 'vitest'
import { parseStoredMeasurement } from './measurementStorage'

describe('parseStoredMeasurement', () => {
  it('accepts a valid stored measurement', () => {
    const stored = {
      groupStartTimes: { first: 1000 },
      finishTimes: [2000],
      countdown: { startTime: 3000, groupNames: ['second'] },
      hasEnded: false,
    }
    expect(parseStoredMeasurement(stored)).toEqual(stored)
  })

  it.each([null, 'text', [], { groupStartTimes: {}, finishTimes: ['x'], countdown: null, hasEnded: false }])(
    'rejects invalid stored value %j',
    (stored) => {
      expect(parseStoredMeasurement(stored)).toBeNull()
    },
  )
})
