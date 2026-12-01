import { describe, expect, it } from 'vitest'
import type { Soldier, Test } from '../db/schema'
import { ALON_CONFIG } from './alonConfig'
import { scoreSoldier } from './scoreSoldier'

const test: Test = {
  id: 'test',
  name: 'test',
  kind: 'alon',
  minRunSeconds: 480,
  status: 'open',
  createdAt: 0,
  timerDeviceId: null,
  timerEndedAt: null,
}

const soldier: Soldier = {
  id: 'soldier',
  testId: 'test',
  bib: 1,
  name: 'Dana',
  teamId: 'team',
  gender: 'M',
  mark: null,
  updatedAt: 0,
}

function runSecondsWithScore(score: number): number {
  const point = ALON_CONFIG.runSecondsToScoreByGender.M.find((candidate) => candidate.score === score)
  if (!point) throw new Error(`Config has no point with score ${score}`)
  return point.value
}

describe('scoreSoldier', () => {
  it('has no time without a run', () => {
    expect(scoreSoldier(test, soldier, null)).toEqual({ runScore: null, grade: 'missing', status: 'missingResults' })
  })

  it('flags a run faster than the minimum for review', () => {
    expect(scoreSoldier(test, soldier, 479).status).toBe('toReview')
  })

  it('passes at the passing score and fails one second slower', () => {
    const passingSeconds = runSecondsWithScore(ALON_CONFIG.passingScore)
    expect(scoreSoldier(test, soldier, passingSeconds)).toMatchObject({ grade: 'pass', status: 'passed' })
    expect(scoreSoldier(test, soldier, passingSeconds + 1)).toMatchObject({ grade: 'fail', status: 'failed' })
  })

  it('grades a fast run as excellent', () => {
    expect(scoreSoldier(test, soldier, runSecondsWithScore(100)).grade).toBe('excellent')
  })
})
