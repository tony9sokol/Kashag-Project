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
  notes: string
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
      notes: cleanNotes(input.notes),
      updatedAt: Date.now(),
    }
    await database.soldiers.add(soldier)
    return { soldier }
  })
}

function cleanNotes(notes: string): string | null {
  const trimmed = notes.trim()
  return trimmed === '' ? null : trimmed
}

export const QUICK_TEAM_NAME = 'ללא צוות'
export const QUICK_COMPANY = 'ללא פלוגה'

export interface QuickSoldierInput {
  name: string
  gender: Gender
  startWaveId: string
  battalion: Battalion | null
  roleType: RoleType | null
  notes: string
  // Optional: without a team the runner goes in ללא צוות, of their company if given.
  teamName?: string
  company?: string
}

// A runner who is not on the list, added straight from a finish number: no team, the wave
// they ran with, and their gender for the score. They go in one shared team, ללא צוות.
export async function addQuickSoldier(testId: string, input: QuickSoldierInput): Promise<AddSoldierResult> {
  const name = normalizeSoldierName(input.name)
  if (name.length < 2) return { error: 'חסר שם מלא' }
  return database.transaction('rw', database.teams, database.soldiers, async () => {
    const isOnList = await database.soldiers
      .where('testId')
      .equals(testId)
      .filter((soldier) => soldier.name === name)
      .count()
    if (isOnList > 0) return { error: `${name} כבר ברשימה. בוחרים מההצעות.` }
    const teams = await database.teams.where('testId').equals(testId).toArray()
    const teamName = input.teamName?.trim() || QUICK_TEAM_NAME
    const listedTeam = teamName === QUICK_TEAM_NAME ? undefined : findTeam(teams, teamName)
    const company = listedTeam?.company ?? (input.company?.trim() || QUICK_COMPANY)
    if (teamName !== QUICK_TEAM_NAME && !listedTeam && company === QUICK_COMPANY)
      return { error: 'צוות חדש: חסרה פלוגה' }
    let team = listedTeam ?? teams.find((existing) => existing.name === teamName && existing.company === company)
    if (!team) {
      team = { id: createId(), testId, name: teamName, company }
      await database.teams.add(team)
    }
    const soldier: Soldier = {
      id: createId(),
      testId,
      bib: null,
      name,
      teamId: team.id,
      gender: input.gender,
      isPraying: false,
      limitedFitnessLevel: null,
      battalion: input.battalion,
      roleType: input.roleType,
      notes: cleanNotes(input.notes),
      startWaveId: input.startWaveId,
      updatedAt: Date.now(),
    }
    await database.soldiers.add(soldier)
    return { soldier }
  })
}

export async function removeSoldier(soldierId: string): Promise<void> {
  await database.soldiers.delete(soldierId)
}
