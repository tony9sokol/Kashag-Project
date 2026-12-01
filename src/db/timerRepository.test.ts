import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadTestData } from './hooks'
import { createTestWithTeams } from '../testing/fixtures'
import {
  COUNTDOWN_SECONDS,
  cancelWave,
  recordFinish,
  startNewMeasurement,
  startWave,
  undoLastFinish,
} from './timerRepository'
import { getLiveFinishes } from './timerSelectors'
import { createTest } from './testsRepository'
import { database } from './database'

const START_TIME = new Date(2026, 11, 1, 8, 0, 0).getTime()

async function startedTest() {
  const { testId, teams } = await createTestWithTeams({ א: ['11', '12'] })
  const test = await database.tests.get(testId)
  if (!test) throw new Error('Missing test')
  await startWave(test, [teams[0].id], 'א')
  vi.setSystemTime(START_TIME + COUNTDOWN_SECONDS * 1000)
  return testId
}

describe('timerRepository', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(START_TIME)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('fixes the wave start at the press time plus the countdown', async () => {
    const testId = await startedTest()
    const [wave] = await database.startWaves.where('testId').equals(testId).toArray()
    expect(wave.startedAt).toBe(START_TIME + COUNTDOWN_SECONDS * 1000)
  })

  it('refuses finishes before any wave has started', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    const test = await database.tests.get(testId)
    if (!test) throw new Error('Missing test')
    await startWave(test, [teams[0].id], 'א')
    expect(await recordFinish(testId)).toBeNull()
  })

  it('hands out bibs in finish order and reuses the bib after undo', async () => {
    const testId = await startedTest()
    expect(await recordFinish(testId)).toBe(1)
    expect(await recordFinish(testId)).toBe(2)
    await undoLastFinish(testId)
    expect(await recordFinish(testId)).toBe(2)
    const data = await loadTestData(testId)
    expect(getLiveFinishes(data?.finishes ?? []).map((finish) => finish.bib)).toEqual([1, 2])
    expect(data?.finishes).toHaveLength(3)
  })

  it('soft-deletes a cancelled wave', async () => {
    const testId = await startedTest()
    const [wave] = await database.startWaves.where('testId').equals(testId).toArray()
    await cancelWave(wave.id)
    expect((await database.startWaves.get(wave.id))?.cancelledAt).not.toBeNull()
  })

  it('clears waves and finishes for a new measurement', async () => {
    const testId = await startedTest()
    await recordFinish(testId)
    await startNewMeasurement(testId)
    const data = await loadTestData(testId)
    expect(getLiveFinishes(data?.finishes ?? [])).toEqual([])
    expect(data?.waves.every((wave) => wave.cancelledAt !== null)).toBe(true)
    expect(data?.test.timerDeviceId).toBeNull()
  })

  it('copies the teams of the latest test into a new test', async () => {
    await createTestWithTeams({ א: ['11', '12'], ב: ['21'] })
    vi.setSystemTime(START_TIME + 1000)
    const nextTestId = await createTest({ name: 'מחזור הבא', kind: 'alon' })
    const copiedTeams = await database.teams.where('testId').equals(nextTestId).toArray()
    expect(copiedTeams.map((team) => team.name).sort()).toEqual(['11', '12', '21'])
  })
})
