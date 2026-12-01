import { describe, expect, it } from 'vitest'
import type { Soldier, Test } from '../db/schema'
import { ALON_CONFIG } from './alonConfig'
import { scoreSoldier } from './scoreSoldier'

const alonTest: Test = {
  id: 'test',
  name: 'test',
  kind: 'alon',
  minRunSeconds: 480,
  status: 'open',
  createdAt: 0,
  timerDeviceId: null,
  timerEndedAt: null,
}

const tracksTest: Test = { ...alonTest, kind: 'tracks' }

const soldier: Soldier = {
  id: 'soldier',
  testId: 'test',
  bib: 1,
  name: 'Dana',
  teamId: 'team',
  gender: 'M',
  track: 'חי"ר',
  mark: null,
  updatedAt: 0,
}

describe('scoreSoldier for alon', () => {
  it('flags a run faster than the minimum for review', () => {
    expect(scoreSoldier(alonTest, soldier, { pushups: 40 }, 479).status).toBe('toReview')
  })

  it('reports missing results without a run time or push-ups', () => {
    expect(scoreSoldier(alonTest, soldier, { pushups: 40 }, null).status).toBe('missingResults')
    expect(scoreSoldier(alonTest, soldier, {}, 700).status).toBe('missingResults')
  })

  it('passes at the passing score and fails just below it', () => {
    const maleTables = ALON_CONFIG.tablesByGender.M
    const runAtPassing = maleTables.runSecondsToScore.find((point) => point.score === ALON_CONFIG.passingScore)
    const pushupsAtPassing = maleTables.pushupsToScore.find((point) => point.score === ALON_CONFIG.passingScore)
    if (!runAtPassing || !pushupsAtPassing) throw new Error('Config has no passing points')
    const passing = scoreSoldier(alonTest, soldier, { pushups: pushupsAtPassing.value }, runAtPassing.value)
    const failing = scoreSoldier(alonTest, soldier, { pushups: pushupsAtPassing.value - 1 }, runAtPassing.value)
    expect(passing.status).toBe('passed')
    expect(passing.finalScore).toBe(ALON_CONFIG.passingScore)
    expect(failing.status).toBe('failed')
  })
})

describe('scoreSoldier for tracks', () => {
  const allPassing = { sprint: 50, pullups: 10, st4: 15, trapbar: 7 }

  it('passes when every station passes', () => {
    expect(scoreSoldier(tracksTest, soldier, allPassing, 700)).toMatchObject({ status: 'passed', excellentCount: 0 })
  })

  it('fails when any station fails, before missing results', () => {
    expect(scoreSoldier(tracksTest, soldier, { ...allPassing, trapbar: 2, sprint: undefined }, 700).status).toBe(
      'failed',
    )
  })

  it('reports missing results when a station is missing', () => {
    expect(scoreSoldier(tracksTest, soldier, { ...allPassing, st4: undefined }, 700).status).toBe('missingResults')
  })

  it('counts excellent stations', () => {
    const results = { sprint: 40, pullups: 15, st4: 15, trapbar: 7 }
    expect(scoreSoldier(tracksTest, soldier, results, 600).excellentCount).toBe(3)
  })

  it('needs a known track', () => {
    expect(scoreSoldier(tracksTest, { ...soldier, track: null }, allPassing, 700).status).toBe('missingResults')
  })
})
