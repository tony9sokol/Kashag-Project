import Dexie, { type EntityTable } from 'dexie'
import type { Finish, Soldier, StartWave, Team, Test } from './schema'

const DATABASE_NAME = 'runTimer'
const PRAYING_MARK = 'מתפלל'
const FIRST_LIMITED_FITNESS_MARK = 'כ"מ 1'

export class RunTimerDatabase extends Dexie {
  tests!: EntityTable<Test, 'id'>
  teams!: EntityTable<Team, 'id'>
  soldiers!: EntityTable<Soldier, 'id'>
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
    this.version(2).stores({ stationResults: null })
    this.version(3)
      .stores({})
      .upgrade((transaction) =>
        transaction
          .table('soldiers')
          .toCollection()
          .modify((soldier) => {
            soldier.isPraying = soldier.mark === PRAYING_MARK
            soldier.limitedFitnessLevel = soldier.mark === FIRST_LIMITED_FITNESS_MARK ? 1 : null
            delete soldier.mark
          }),
      )
  }
}

export const database = new RunTimerDatabase()

export function createId(): string {
  return crypto.randomUUID()
}

export async function clearDatabase(): Promise<void> {
  await Promise.all(database.tables.map((table) => table.clear()))
}
