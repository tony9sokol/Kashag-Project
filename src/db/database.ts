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

  constructor(name = DATABASE_NAME) {
    super(name)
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

// Each team gets its own local database, so tests saved before login and tests of
// another team never mix with the team's shared tests. Modules import this binding live,
// so reassigning it in openSpaceDatabase switches every repository and hook to that database.
export let database = new RunTimerDatabase()

export function openSpaceDatabase(spaceCode: string): RunTimerDatabase {
  database.close()
  database = new RunTimerDatabase(spaceDatabaseName(spaceCode))
  return database
}

export function spaceDatabaseName(spaceCode: string): string {
  return `${DATABASE_NAME}.space.${spaceCode}`
}

export function createId(): string {
  return crypto.randomUUID()
}

export async function clearDatabase(): Promise<void> {
  await Promise.all(database.tables.map((table) => table.clear()))
}
