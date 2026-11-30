import { describe, expect, it } from 'vitest'
import { parseStoredGroups } from './groupStorage'

describe('parseStoredGroups', () => {
  it('reads groups with runners', () => {
    const stored = [{ name: 'first', runnerNames: ['Dana'] }]
    expect(parseStoredGroups(stored)).toEqual(stored)
  })

  it('reads plain group names as groups with no runners', () => {
    expect(parseStoredGroups(['first'])).toEqual([{ name: 'first', runnerNames: [] }])
  })

  it.each([null, 'text', [{ name: 'first' }], [{ name: 'first', runnerNames: [3] }]])(
    'rejects invalid stored value %j',
    (stored) => {
      expect(parseStoredGroups(stored)).toBeNull()
    },
  )
})
