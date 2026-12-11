import { createId, database } from './database'
import { getDeviceId } from './deviceId'
import { MAXIMUM_FINISHES, MAXIMUM_WAVES, type Test } from './schema'
import { releaseBibs } from './soldiersRepository'
import { getActiveWaves, getLiveFinishes, getNextBib, getStartedWaves } from './timerSelectors'

const MILLISECONDS_PER_SECOND = 1000
export const COUNTDOWN_SECONDS = 10

export interface WaveSelection {
  teamIds: string[]
  markGroups: string[]
  label: string
}

export async function startWave(test: Test, selection: WaveSelection): Promise<boolean> {
  return database.transaction('rw', database.tests, database.startWaves, database.teams, async () => {
    const activeWaves = getActiveWaves(await database.startWaves.where('testId').equals(test.id).toArray())
    if (activeWaves.length >= MAXIMUM_WAVES) return false
    // An empty selection is allowed only with no list yet: everyone runs, names come after.
    const isEmpty = selection.teamIds.length + selection.markGroups.length === 0
    if (isEmpty && (await database.teams.where('testId').equals(test.id).count()) > 0) return false
    await database.startWaves.add({
      id: createId(),
      testId: test.id,
      waveNumber: activeWaves.length + 1,
      label: selection.label,
      teamIds: selection.teamIds,
      markGroups: selection.markGroups,
      startedAt: Date.now() + COUNTDOWN_SECONDS * MILLISECONDS_PER_SECOND,
      cancelledAt: null,
    })
    if (test.timerDeviceId === null) await database.tests.update(test.id, { timerDeviceId: getDeviceId() })
    return true
  })
}

export async function cancelWave(waveId: string): Promise<void> {
  await database.startWaves.update(waveId, { cancelledAt: Date.now() })
}

export async function recordFinish(testId: string): Promise<number | null> {
  const finishedAt = Date.now()
  return database.transaction('rw', database.startWaves, database.finishes, async () => {
    const waves = await database.startWaves.where('testId').equals(testId).toArray()
    const finishes = await database.finishes.where('testId').equals(testId).toArray()
    if (getStartedWaves(waves, finishedAt).length === 0) return null
    if (getLiveFinishes(finishes).length >= MAXIMUM_FINISHES) return null
    const bib = getNextBib(finishes)
    await database.finishes.add({ id: createId(), testId, bib, finishedAt, deviceId: getDeviceId(), deletedAt: null })
    return bib
  })
}

export async function undoLastFinish(testId: string): Promise<void> {
  await database.transaction('rw', database.finishes, database.soldiers, async () => {
    const liveFinishes = getLiveFinishes(await database.finishes.where('testId').equals(testId).toArray())
    const lastFinish = liveFinishes[liveFinishes.length - 1]
    if (!lastFinish) return
    await database.finishes.update(lastFinish.id, { deletedAt: Date.now() })
    await releaseBibs(testId, [lastFinish.bib])
  })
}

export async function endMeasurement(testId: string): Promise<void> {
  const endedAt = Date.now()
  await database.transaction('rw', database.tests, database.startWaves, async () => {
    await database.startWaves
      .where('testId')
      .equals(testId)
      .filter((wave) => wave.cancelledAt === null && wave.startedAt > endedAt)
      .modify({ cancelledAt: endedAt })
    await database.tests.update(testId, { timerEndedAt: endedAt })
  })
}

export async function startNewMeasurement(testId: string): Promise<void> {
  const removedAt = Date.now()
  const tables = [database.tests, database.startWaves, database.finishes, database.soldiers]
  await database.transaction('rw', tables, async () => {
    const liveBibs = getLiveFinishes(await database.finishes.where('testId').equals(testId).toArray()).map(
      (finish) => finish.bib,
    )
    await releaseBibs(testId, liveBibs)
    await database.startWaves
      .where('testId')
      .equals(testId)
      .filter((wave) => wave.cancelledAt === null)
      .modify({ cancelledAt: removedAt })
    await database.finishes
      .where('testId')
      .equals(testId)
      .filter((finish) => finish.deletedAt === null)
      .modify({ deletedAt: removedAt })
    await database.tests.update(testId, { timerEndedAt: null, timerDeviceId: null })
  })
}
