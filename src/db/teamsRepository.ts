import { createId, database } from './database'
import type { Team } from './schema'

export type TeamSaveResult = { isSaved: true } | { isSaved: false; reason: 'nameTaken' | 'hasSoldiers' }

export async function addTeam(testId: string, name: string, company: string): Promise<TeamSaveResult> {
  return database.transaction('rw', database.teams, async () => {
    const teams = await database.teams.where('testId').equals(testId).toArray()
    if (isTeamNameTaken(teams, name, null)) return { isSaved: false, reason: 'nameTaken' }
    await database.teams.add({ id: createId(), testId, name: name.trim(), company: company.trim() })
    return { isSaved: true }
  })
}

export async function updateTeam(team: Team, name: string, company: string): Promise<TeamSaveResult> {
  return database.transaction('rw', database.teams, async () => {
    const teams = await database.teams.where('testId').equals(team.testId).toArray()
    if (isTeamNameTaken(teams, name, team.id)) return { isSaved: false, reason: 'nameTaken' }
    await database.teams.update(team.id, { name: name.trim(), company: company.trim() })
    return { isSaved: true }
  })
}

export async function removeTeam(team: Team): Promise<TeamSaveResult> {
  return database.transaction('rw', database.teams, database.soldiers, async () => {
    const soldierCount = await database.soldiers
      .where('testId')
      .equals(team.testId)
      .filter((soldier) => soldier.teamId === team.id)
      .count()
    if (soldierCount > 0) return { isSaved: false, reason: 'hasSoldiers' }
    await database.teams.delete(team.id)
    return { isSaved: true }
  })
}

function isTeamNameTaken(teams: Team[], name: string, ignoredTeamId: string | null): boolean {
  return teams.some((team) => team.id !== ignoredTeamId && team.name === name.trim())
}
