import { useLiveQuery } from 'dexie-react-hooks'
import { database } from './database'
import type { Gender, StartWave, Test, TestData } from './schema'

export function useTests(): Test[] | undefined {
  return useLiveQuery(() => database.tests.orderBy('createdAt').reverse().toArray())
}

export function useTestData(testId: string): TestData | null | undefined {
  return useLiveQuery(() => loadTestData(testId), [testId])
}

export interface KnownSoldier {
  name: string
  gender: Gender
  teamName: string
}

export function useKnownSoldiers(): KnownSoldier[] {
  return useLiveQuery(loadKnownSoldiers) ?? []
}

async function loadKnownSoldiers(): Promise<KnownSoldier[]> {
  const [soldiers, teams] = await Promise.all([database.soldiers.toArray(), database.teams.toArray()])
  const teamNamesById = new Map(teams.map((team) => [team.id, team.name]))
  return soldiers
    .sort((first, second) => second.updatedAt - first.updatedAt)
    .map((soldier) => ({
      name: soldier.name,
      gender: soldier.gender,
      teamName: teamNamesById.get(soldier.teamId) ?? '',
    }))
}

export async function loadTestData(testId: string): Promise<TestData | null> {
  const test = await database.tests.get(testId)
  if (!test) return null
  const [teams, soldiers, stationResults, waves, finishes] = await Promise.all([
    database.teams.where('testId').equals(testId).toArray(),
    database.soldiers.where('testId').equals(testId).toArray(),
    database.stationResults.where('testId').equals(testId).toArray(),
    database.startWaves.where('testId').equals(testId).toArray(),
    database.finishes.where('testId').equals(testId).toArray(),
  ])
  return { test, teams, soldiers, stationResults, waves: waves.map(withMarkGroups), finishes }
}

function withMarkGroups(wave: StartWave): StartWave {
  return { ...wave, markGroups: wave.markGroups ?? [] }
}
