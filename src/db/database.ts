import Dexie, { type EntityTable } from 'dexie'
import type { Finish, Soldier, StartWave, StationResult, Team, Test } from './schema'

const DATABASE_NAME = 'runTimer'

export class RunTimerDatabase extends Dexie {
  tests!: EntityTable<Test, 'id'>
  teams!: EntityTable<Team, 'id'>
  soldiers!: EntityTable<Soldier, 'id'>
  stationResults!: EntityTable<StationResult, 'id'>
  startWaves!: EntityTable<StartWave, 'id'>
  finishes!: EntityTable<Finish, 'id'>

  constructor() {
    super(DATABASE_NAME)
    this.version(1).stores({
      tests: 'id, createdAt',
      teams: 'id, testId',
      soldiers: 'id, testId',
      stationResults: 'id, testId, soldierId',
      startWaves: 'id, testId',
      finishes: 'id, testId',
    })
  }
}

export const database = new RunTimerDatabase()

export function createId(): string {
  return crypto.randomUUID()
}

export async function clearDatabase(): Promise<void> {
  await Promise.all(database.tables.map((table) => table.clear()))
}
