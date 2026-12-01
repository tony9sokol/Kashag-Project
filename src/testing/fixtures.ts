import { createId, database } from '../db/database'
import type { Gender, Team } from '../db/schema'
import { addTeam } from '../db/teamsRepository'
import { createTest } from '../db/testsRepository'

export async function createTestWithTeams(
  teamsByCompany: Record<string, string[]>,
): Promise<{ testId: string; teams: Team[] }> {
  const testId = await createTest({ name: 'מחזור בדיקה', kind: 'alon' })
  for (const [company, teamNames] of Object.entries(teamsByCompany)) {
    for (const teamName of teamNames) await addTeam(testId, teamName, company)
  }
  return { testId, teams: await database.teams.where('testId').equals(testId).toArray() }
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
    mark: null,
    updatedAt: Date.now(),
  })
  return soldierId
}
