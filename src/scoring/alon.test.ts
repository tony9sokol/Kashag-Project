import { describe, expect, it } from 'vitest'
import { gradeScore, interpolateScore, scoreRun } from './alon'
import type { AlonConfig } from './alonConfig'

const runTable = [
  { value: 600, score: 100 },
  { value: 720, score: 80 },
  { value: 840, score: 60 },
]

const config: AlonConfig = {
  runSecondsToScoreByGender: { M: runTable, F: runTable },
  passingScore: 60,
  excellentScore: 90,
}

describe('interpolateScore', () => {
  it.each([
    [500, 100],
    [600, 100],
    [660, 90],
    [720, 80],
    [780, 70],
    [840, 60],
    [900, 60],
  ])('maps %i to %i', (value, expected) => {
    expect(interpolateScore(runTable, value)).toBeCloseTo(expected)
  })

  it('accepts a table in any order', () => {
    expect(interpolateScore([...runTable].reverse(), 660)).toBeCloseTo(90)
  })
})

describe('scoreRun', () => {
  it('rounds to one decimal', () => {
    expect(scoreRun(config, 'M', 701)).toBe(83.2)
  })

  it('has no score without a run time', () => {
    expect(scoreRun(config, 'F', null)).toBeNull()
  })
})

describe('gradeScore', () => {
  it.each([
    [null, 'missing'],
    [59.9, 'fail'],
    [60, 'pass'],
    [89.9, 'pass'],
    [90, 'excellent'],
  ] as const)('grades %s as %s', (score, expected) => {
    expect(gradeScore(config, score)).toBe(expected)
  })
})
