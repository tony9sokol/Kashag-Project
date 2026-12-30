import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadTestData } from './hooks'
import { createTestWithTeams, registerSoldier } from '../testing/fixtures'
import { assignBib } from './soldiersRepository'
import {
  COUNTDOWN_SECONDS,
  cancelWave,
  endMeasurement,
  recordFinish,
  startNewMeasurement,
  startWave,
  undoLastFinish,
} from './timerRepository'
import { findWaveOfSoldier, getLiveFinishes } from './timerSelectors'
import { database } from './database'
import { saveClockSync } from '../lib/sharedClock'

const START_TIME = new Date(2026, 11, 1, 8, 0, 0).getTime()

async function startedTest() {
  const { testId, teams } = await createTestWithTeams({ א: ['11', '12'] })
  const test = await database.tests.get(testId)
  if (!test) throw new Error('Missing test')
  await startWave(test, { teamIds: [teams[0].id], markGroups: [], label: 'א' })
  vi.setSystemTime(START_TIME + COUNTDOWN_SECONDS * 1000)
  return testId
}

async function startedTestWithOtherPhoneTiming() {
  const testId = await startedTest()
  await database.tests.update(testId, { timerDeviceId: 'start-phone' })
  return { testId }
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
    await startWave(test, { teamIds: [teams[0].id], markGroups: [], label: 'א' })
    expect(await recordFinish(testId)).toBeNull()
  })

  it('lets a phone that only finishes record before the start reached it', async () => {
    const { testId } = await createTestWithTeams({ א: ['11'] })
    expect(await recordFinish(testId, true)).toBe(1)
    expect(await recordFinish(testId, true)).toBe(2)
  })

  it('lets the finish phone record when a start phone left on both took the timer', async () => {
    const { testId } = await startedTestWithOtherPhoneTiming()
    // Another phone holds the timer: a phone doing both only watches...
    expect(await recordFinish(testId)).toBeNull()
    // ...but the phone chosen to finish records.
    expect(await recordFinish(testId, true)).toBe(1)
  })

  it('gives the timer to the phone that records the first finish', async () => {
    const { testId } = await createTestWithTeams({ א: ['11'] })
    await recordFinish(testId, true)
    expect((await database.tests.get(testId))?.timerDeviceId).not.toBeNull()
  })

  it('leaves the timer free when a phone that only starts starts a wave', async () => {
    const { testId, teams } = await createTestWithTeams({ א: ['11'] })
    const test = await database.tests.get(testId)
    if (!test) throw new Error('Missing test')
    await startWave(test, { teamIds: [teams[0].id], markGroups: [], label: 'א' }, false)
    expect((await database.tests.get(testId))?.timerDeviceId).toBeNull()
    await startWave(test, { teamIds: [], markGroups: [], label: 'כולם' })
    expect((await database.tests.get(testId))?.timerDeviceId).not.toBeNull()
  })

  it('uses the shared clock: a phone 3 seconds slow still stamps the server time', async () => {
    saveClockSync({ offsetMilliseconds: 3000, accuracyMilliseconds: 50, measuredAt: START_TIME })
    try {
      const testId = await startedTest()
      const [wave] = await database.startWaves.where('testId').equals(testId).toArray()
      expect(wave.startedAt).toBe(START_TIME + 3000 + COUNTDOWN_SECONDS * 1000)
    } finally {
      saveClockSync({ offsetMilliseconds: 0, accuracyMilliseconds: 50, measuredAt: START_TIME })
    }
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

  it('cancels a wave still counting down when the measurement ends', async () => {
    const testId = await startedTest()
    const test = await database.tests.get(testId)
    const [, secondTeam] = await database.teams.where('testId').equals(testId).toArray()
    if (!test) throw new Error('Missing test')
    await startWave(test, { teamIds: [secondTeam.id], markGroups: [], label: 'ב' })
    await endMeasurement(testId)
    const waves = await database.startWaves.where('testId').equals(testId).toArray()
    expect(waves.map((wave) => wave.cancelledAt === null).sort()).toEqual([false, true])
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

  it('frees the numbers given to soldiers on undo and on a new measurement', async () => {
    const testId = await startedTest()
    const [team] = await database.teams.where('testId').equals(testId).toArray()
    const firstId = await registerSoldier(testId, team, 'דנה כהן', null)
    const secondId = await registerSoldier(testId, team, 'אורי לוי', null)
    await recordFinish(testId)
    await recordFinish(testId)
    await assignBib(testId, firstId, 1)
    await assignBib(testId, secondId, 2)
    await undoLastFinish(testId)
    expect((await database.soldiers.get(secondId))?.bib).toBeNull()
    expect((await database.soldiers.get(firstId))?.bib).toBe(1)
    await startNewMeasurement(testId)
    expect((await database.soldiers.get(firstId))?.bib).toBeNull()
  })

  it('starts everyone at once, listed or not', async () => {
    const { testId } = await createTestWithTeams({})
    const test = await database.tests.get(testId)
    if (!test) throw new Error('Missing test')
    expect(await startWave(test, { teamIds: [], markGroups: [], label: 'כולם' })).toBe(true)
    vi.setSystemTime(START_TIME + COUNTDOWN_SECONDS * 1000)
    expect(await recordFinish(testId)).toBe(1)

    // Someone added later from the settings still belongs to that start.
    await database.teams.add({ id: 'late-team', testId, name: '11', company: 'א' })
    const data = await loadTestData(testId)
    const soldier = {
      id: 's',
      testId,
      bib: 1,
      name: 'דנה',
      teamId: 'late-team',
      gender: 'F' as const,
      isPraying: false,
      limitedFitnessLevel: null,
      updatedAt: 0,
    }
    expect(findWaveOfSoldier(data!.waves, soldier)?.label).toBe('כולם')

    const { testId: listedTestId } = await createTestWithTeams({ א: ['11'] })
    const listedTest = await database.tests.get(listedTestId)
    expect(await startWave(listedTest!, { teamIds: [], markGroups: [], label: 'כולם' })).toBe(true)
  })

  it('finds the start of a company started by name, for soldiers listed after it', async () => {
    const { testId } = await createTestWithTeams({})
    const test = await database.tests.get(testId)
    expect(await startWave(test!, { teamIds: [], markGroups: [], companies: ['ד'], label: 'ד' })).toBe(true)
    await database.teams.add({ id: 'late', testId, name: '41', company: 'ד' })
    const data = await loadTestData(testId)
    const listedLater = {
      id: 's',
      testId,
      bib: 1,
      name: 'דנה',
      teamId: 'late',
      gender: 'F' as const,
      isPraying: false,
      limitedFitnessLevel: null,
      updatedAt: 0,
    }
    expect(findWaveOfSoldier(data!.waves, listedLater, data!.teams)?.label).toBe('ד')
    expect(findWaveOfSoldier(data!.waves, { ...listedLater, teamId: 'other' }, data!.teams)).toBeNull()
  })
})
