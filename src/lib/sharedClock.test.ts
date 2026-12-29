import { describe, expect, it } from 'vitest'
import { bestClockSync, clockSyncFrom } from './sharedClock'

describe('sharedClock', () => {
  it('takes the server time as the middle of the round trip', () => {
    expect(clockSyncFrom(1000, 1200, 4100)).toEqual({
      offsetMilliseconds: 3000,
      accuracyMilliseconds: 100,
      measuredAt: 1200,
    })
  })

  it('keeps the measurement with the shortest round trip', () => {
    const slow = clockSyncFrom(0, 800, 3400)
    const fast = clockSyncFrom(0, 100, 3050)
    expect(bestClockSync([slow, fast])).toBe(fast)
    expect(bestClockSync([])).toBeNull()
  })
})
