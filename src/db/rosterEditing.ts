import { findTeam } from './teamIdentity'
import { companyForLetter, companyLetterOf, UNKNOWN_COMPANY_ERROR } from './companyLetter'
import { createId, database } from './database'
import type { Battalion, Gender, LimitedFitnessLevel, Soldier, TestLevel } from './schema'
import { normalizeSoldierName } from './soldiersRepository'

export interface ManualSoldierInput {
  name: string
  teamName: string
  company: string
  gender: Gender
  isPraying: boolean
  limitedFitnessLevel: LimitedFitnessLevel | null
  battalion: Battalion | null
  testLevel: TestLevel | null
  notes: string
}

export type AddSoldierResult = { soldier: Soldier; error?: never } | { soldier?: never; error: string }

// Adds one soldier without a file, under the same rules as a file row: a full name, a
// team, and a company for a team that does not exist yet. An existing team keeps its company.
export async function addSoldierManually(testId: string, input: ManualSoldierInput): Promise<AddSoldierResult> {
  const name = normalizeSoldierName(input.name)
  const teamName = input.teamName.trim()
  const letter = companyLetterOf(input.company)
  if (name.length < 2) return { error: 'חסר שם מלא' }
  if (!teamName) return { error: 'חסר צוות' }
  if (!input.company.trim()) return { error: 'חסרה פלוגה' }
  if (!letter) return { error: UNKNOWN_COMPANY_ERROR }
  return database.transaction('rw', database.teams, database.soldiers, async () => {
    const teams = await database.teams.where('testId').equals(testId).toArray()
    const company = companyForLetter(letter, teams)
    const key = { name: teamName, company, battalion: input.battalion }
    let team = findTeam(teams, key)
    if (!team) {
      team = { id: createId(), testId, name: teamName, company, battalion: input.battalion }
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
      testLevel: input.testLevel,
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
  testLevel: TestLevel | null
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
    const typed = input.company?.trim() ?? ''
    const letter = typed && typed !== QUICK_COMPANY ? companyLetterOf(typed) : null
    if (typed && typed !== QUICK_COMPANY && !letter) return { error: UNKNOWN_COMPANY_ERROR }
    const company = letter ? companyForLetter(letter, teams) : QUICK_COMPANY
    if (teamName !== QUICK_TEAM_NAME && company === QUICK_COMPANY) return { error: 'חסרה פלוגה לצוות' }
    const battalion = teamName === QUICK_TEAM_NAME ? null : input.battalion
    let team = findTeam(teams, { name: teamName, company, battalion })
    if (!team) {
      team = { id: createId(), testId, name: teamName, company, battalion }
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
      testLevel: input.testLevel,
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

export interface SoldierEdit {
  name: string
  teamName: string
  company: string
  gender: Gender
  isPraying: boolean
  limitedFitnessLevel: LimitedFitnessLevel | null
  battalion: Battalion | null
  testLevel: TestLevel | null
  notes: string
}

// Changes a soldier's details: their results and finish number stay. A team, company or
// battalion that does not exist yet is created; the old team stays for others in it.
export async function updateSoldier(soldierId: string, edit: SoldierEdit): Promise<{ error?: string }> {
  const name = normalizeSoldierName(edit.name)
  const teamName = edit.teamName.trim()
  const typed = edit.company.trim()
  if (name.length < 2) return { error: 'חסר שם מלא' }
  if (!teamName) return { error: 'חסר צוות' }
  if (!typed) return { error: 'חסרה פלוגה' }
  return database.transaction('rw', database.teams, database.soldiers, async () => {
    const soldier = await database.soldiers.get(soldierId)
    if (!soldier) return { error: 'החייל כבר לא ברשימה' }
    const teams = await database.teams.where('testId').equals(soldier.testId).toArray()
    // A company the soldier already has stays as it is; a new one is one of the six letters.
    const current = teams.find((each) => each.id === soldier.teamId)?.company
    const letter = companyLetterOf(typed)
    if (typed !== current && !letter) return { error: UNKNOWN_COMPANY_ERROR }
    const company = typed === current || !letter ? typed : companyForLetter(letter, teams)
    const key = { name: teamName, company, battalion: edit.battalion }
    let team = findTeam(teams, key)
    if (!team) {
      team = { id: createId(), testId: soldier.testId, name: teamName, company, battalion: edit.battalion }
      await database.teams.add(team)
    }
    const teamId = team.id
    const isRepeated = await database.soldiers
      .where('testId')
      .equals(soldier.testId)
      .filter((other) => other.id !== soldierId && other.teamId === teamId && other.name === name)
      .count()
    if (isRepeated > 0) return { error: `${name} כבר ברשימה בצוות ${teamName}` }
    await database.soldiers.update(soldierId, {
      name,
      teamId,
      gender: edit.gender,
      isPraying: edit.isPraying,
      limitedFitnessLevel: edit.limitedFitnessLevel,
      battalion: edit.battalion,
      testLevel: edit.testLevel,
      // The level now says it; a role from before levels would only disagree.
      roleType: null,
      notes: cleanNotes(edit.notes),
      updatedAt: Date.now(),
    })
    return {}
  })
}

// Renames a company in one go, for example when a list said ארבל for company א. A team that
// then matches one already in the new company joins it: its soldiers move there.
export async function renameCompany(testId: string, from: string, to: string): Promise<{ error?: string }> {
  const target = to.trim()
  if (!target) return { error: 'חסר שם פלוגה' }
  if (target === from) return {}
  return database.transaction('rw', [database.teams, database.soldiers, database.startWaves], async () => {
    const teams = await database.teams.where('testId').equals(testId).toArray()
    for (const team of teams.filter((each) => each.company === from)) {
      const existing = findTeam(teams, { name: team.name, company: target, battalion: team.battalion ?? null })
      if (!existing) {
        await database.teams.update(team.id, { company: target })
        continue
      }
      const members = await database.soldiers
        .where('testId')
        .equals(testId)
        .filter((s) => s.teamId === team.id)
        .toArray()
      for (const soldier of members)
        await database.soldiers.update(soldier.id, { teamId: existing.id, updatedAt: Date.now() })
      const waves = await database.startWaves.where('testId').equals(testId).toArray()
      for (const wave of waves.filter((each) => each.teamIds.includes(team.id)))
        await database.startWaves.update(wave.id, {
          teamIds: [...new Set(wave.teamIds.map((id) => (id === team.id ? existing.id : id)))],
        })
      await database.teams.delete(team.id)
    }
    return {}
  })
}
