import { findTeam } from '../import/validateRosterRows'
import { createId, database } from './database'
import type { Battalion, Gender, LimitedFitnessLevel, RoleType, Soldier } from './schema'
import { normalizeSoldierName } from './soldiersRepository'

export interface ManualSoldierInput {
  name: string
  teamName: string
  company: string
  gender: Gender
  isPraying: boolean
  limitedFitnessLevel: LimitedFitnessLevel | null
  battalion: Battalion | null
  roleType: RoleType | null
}

export type AddSoldierResult = { soldier: Soldier; error?: never } | { soldier?: never; error: string }

// Adds one soldier without a file, under the same rules as a file row: a full name, a
// team, and a company for a team that does not exist yet. An existing team keeps its company.
export async function addSoldierManually(testId: string, input: ManualSoldierInput): Promise<AddSoldierResult> {
  const name = normalizeSoldierName(input.name)
  const teamName = input.teamName.trim()
  const company = input.company.trim()
  if (name.length < 2) return { error: 'חסר שם מלא' }
  if (!teamName) return { error: 'חסר צוות' }
  return database.transaction('rw', database.teams, database.soldiers, async () => {
    const teams = await database.teams.where('testId').equals(testId).toArray()
    let team = findTeam(teams, teamName)
    if (!team) {
      if (!company) return { error: 'צוות חדש: חסרה פלוגה' }
      team = { id: createId(), testId, name: teamName, company }
      await database.teams.add(team)
    }
    const teamId = team.id
    const isRepeated = await database.soldiers
      .where('testId')
      .equals(testId)
      .filter((soldier) => soldier.teamId === teamId && soldier.name === name)
      .count()
    if (isRepeated > 0) return { error: `${name} כבר ברשימה בצוות ${teamName}` }
    const soldier: Soldier = {
      id: createId(),
      testId,
      bib: null,
      name,
      teamId,
      gender: input.gender,
      isPraying: input.isPraying,
      limitedFitnessLevel: input.limitedFitnessLevel,
      battalion: input.battalion,
      roleType: input.roleType,
      updatedAt: Date.now(),
    }
    await database.soldiers.add(soldier)
    return { soldier }
  })
}

export async function removeSoldier(soldierId: string): Promise<void> {
  await database.soldiers.delete(soldierId)
}
