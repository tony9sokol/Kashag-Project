import { useLiveQuery } from 'dexie-react-hooks'
import { database, type RunTimerDatabase } from './database'
import type { StartWave, Test, TestData } from './schema'

export function useTests(): Test[] | undefined {
  return useLiveQuery(() => database.tests.orderBy('createdAt').reverse().toArray())
}

export function useTestData(testId: string): TestData | null | undefined {
  return useLiveQuery(() => loadTestData(testId), [testId])
}

export async function loadTestData(testId: string, from: RunTimerDatabase = database): Promise<TestData | null> {
  const test = await from.tests.get(testId)
  if (!test) return null
  const [teams, soldiers, waves, finishes] = await Promise.all([
    from.teams.where('testId').equals(testId).toArray(),
    from.soldiers.where('testId').equals(testId).toArray(),
    from.startWaves.where('testId').equals(testId).toArray(),
    from.finishes.where('testId').equals(testId).toArray(),
  ])
  return { test, teams, soldiers, waves: waves.map(withMarkGroups), finishes }
}

function withMarkGroups(wave: StartWave): StartWave {
  return { ...wave, markGroups: wave.markGroups ?? [] }
}
