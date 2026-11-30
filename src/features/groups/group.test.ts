import { describe, expect, it } from 'vitest'
import { parseRunnerNames } from './group'

describe('parseRunnerNames', () => {
  it('reads one trimmed name per line and skips blanks and repeats', () => {
    expect(parseRunnerNames(' Dana \n\nNoam\r\nDana\n')).toEqual(['Dana', 'Noam'])
  })
})
