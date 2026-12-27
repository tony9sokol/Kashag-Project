import { getDeviceId } from '../db/deviceId'
import type { TestData } from '../db/schema'
import { getActiveWaves, getCountdownWave, getLiveFinishes, getStartedWaves } from '../db/timerSelectors'

export type TestStep = 'closed' | 'ended' | 'countdown' | 'running' | 'ready' | 'noSoldiers'

// Where the test stands right now, for the header, the home card and the menus.
export function findTestStep(testData: TestData, currentTime: number): TestStep {
  if (testData.test.status === 'closed') return 'closed'
  if (testData.test.timerEndedAt !== null) return 'ended'
  if (getStartedWaves(testData.waves, currentTime).length > 0) return 'running'
  if (getCountdownWave(testData.waves, currentTime)) return 'countdown'
  return testData.soldiers.length > 0 ? 'ready' : 'noSoldiers'
}

export function isTimerOnOtherDevice(testData: TestData): boolean {
  return testData.test.timerDeviceId !== null && testData.test.timerDeviceId !== getDeviceId()
}

export function findFirstStartedAt(testData: TestData): number | null {
  return getActiveWaves(testData.waves)[0]?.startedAt ?? null
}

export function countUnnamedFinishes(testData: TestData): number {
  const namedBibs = new Set(testData.soldiers.map((soldier) => soldier.bib))
  return getLiveFinishes(testData.finishes).filter((finish) => !namedBibs.has(finish.bib)).length
}

export function countSoldiers(count: number): string {
  return count === 1 ? 'חייל אחד' : `${count} חיילים`
}
