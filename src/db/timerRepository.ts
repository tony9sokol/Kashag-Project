import { sharedNow } from '../lib/sharedClock'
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
  companies?: string[]
  label: string
}

// A phone that only starts (another records the finishes) does not take the timer.
export async function startWave(test: Test, selection: WaveSelection, takesTimer = true): Promise<boolean> {
  return database.transaction('rw', database.tests, database.startWaves, async () => {
    const activeWaves = getActiveWaves(await database.startWaves.where('testId').equals(test.id).toArray())
    if (activeWaves.length >= MAXIMUM_WAVES) return false
    // An empty selection starts everyone still waiting, listed or not.
    await database.startWaves.add({
      id: createId(),
      testId: test.id,
      waveNumber: activeWaves.length + 1,
      label: selection.label,
      teamIds: selection.teamIds,
      markGroups: selection.markGroups,
      companies: selection.companies ?? [],
      startedAt: sharedNow() + COUNTDOWN_SECONDS * MILLISECONDS_PER_SECOND,
      cancelledAt: null,
    })
    if (takesTimer && test.timerDeviceId === null)
      await database.tests.update(test.id, { timerDeviceId: getDeviceId() })
    return true
  })
}

// Moves the timer to this phone, for when the measuring phone is stuck or out of battery.
// From then on the other phone only watches; finish numbers continue from the last one
// this phone has received.
export async function takeOverTimer(testId: string): Promise<void> {
  await database.tests.update(testId, { timerDeviceId: getDeviceId() })
}

export async function cancelWave(waveId: string): Promise<void> {
  await database.startWaves.update(waveId, { cancelledAt: sharedNow() })
}

// A phone that only finishes records even before the start reached it (no reception at the
// start line): the start's time is filled in once it arrives. It records even when another
// phone holds the timer: it was chosen as the one that finishes.
export async function recordFinish(testId: string, isFinishPhone = false): Promise<number | null> {
  const finishedAt = sharedNow()
  const beforeStart = isFinishPhone
  return database.transaction('rw', database.tests, database.startWaves, database.finishes, async () => {
    // A phone whose timer was taken over records nothing more.
    const test = await database.tests.get(testId)
    if (!isFinishPhone && test?.timerDeviceId && test.timerDeviceId !== getDeviceId()) return null
    const waves = await database.startWaves.where('testId').equals(testId).toArray()
    const finishes = await database.finishes.where('testId').equals(testId).toArray()
    if (!beforeStart && getStartedWaves(waves, finishedAt).length === 0) return null
    if (getLiveFinishes(finishes).length >= MAXIMUM_FINISHES) return null
    const bib = getNextBib(finishes)
    // The phone that records the first finish is the one timing, also when it only finishes.
    if (!test?.timerDeviceId) await database.tests.update(testId, { timerDeviceId: getDeviceId() })
    await database.finishes.add({ id: createId(), testId, bib, finishedAt, deviceId: getDeviceId(), deletedAt: null })
    return bib
  })
}

export async function undoLastFinish(testId: string): Promise<void> {
  await database.transaction('rw', database.finishes, database.soldiers, async () => {
    const liveFinishes = getLiveFinishes(await database.finishes.where('testId').equals(testId).toArray())
    const lastFinish = liveFinishes[liveFinishes.length - 1]
    if (!lastFinish) return
    await database.finishes.update(lastFinish.id, { deletedAt: sharedNow() })
    await releaseBibs(testId, [lastFinish.bib])
  })
}

export async function endMeasurement(testId: string): Promise<void> {
  const endedAt = sharedNow()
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
  const removedAt = sharedNow()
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
