import { createId, database } from '../db/database'
import type { Gender, Team } from '../db/schema'
import { createTest } from '../db/testsRepository'

export async function createTestWithTeams(
  teamsByCompany: Record<string, string[]>,
): Promise<{ testId: string; teams: Team[] }> {
  const testId = await createTest({ name: 'מחזור בדיקה', kind: 'alon' })
  const teams = Object.entries(teamsByCompany).flatMap(([company, teamNames]) =>
    teamNames.map((name) => ({ id: createId(), testId, name, company })),
  )
  await database.teams.bulkAdd(teams)
  return { testId, teams }
}

export async function registerSoldier(
  testId: string,
  team: Team,
  name: string,
  bib: number | null,
  gender: Gender = 'M',
): Promise<string> {
  const soldierId = createId()
  await database.soldiers.add({
    id: soldierId,
    testId,
    bib,
    name,
    teamId: team.id,
    gender,
    isPraying: false,
    limitedFitnessLevel: null,
    updatedAt: Date.now(),
  })
  return soldierId
}
