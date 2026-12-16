import { createId, database } from '../db/database'
import type { Soldier, Team } from '../db/schema'
import {
  parseBattalion,
  parseGender,
  parseLimitedFitnessLevel,
  parsePraying,
  parseRoleType,
} from '../db/soldierValidation'
import { normalizeSoldierName } from '../db/soldiersRepository'
import { getActiveWaves } from '../db/timerSelectors'
import { planRosterReplacement } from './rosterReplacement'
import { findTeam, type PreviewRow } from './validateRosterRows'

export async function replaceRoster(testId: string, rows: PreviewRow[]): Promise<void> {
  if (rows.some((row) => row.errors.length > 0)) throw new Error('Roster rows have errors')
  await database.transaction('rw', database.teams, database.soldiers, database.startWaves, async () => {
    const teams = await syncTeams(testId, rows)
    const soldiers = await database.soldiers.where('testId').equals(testId).toArray()
    const plan = planRosterReplacement(rows, teams, soldiers)
    await database.soldiers.bulkDelete(plan.removed.map((soldier) => soldier.id))
    await database.soldiers.bulkPut([
      ...plan.kept.map(({ row, soldier }) => buildSoldier(testId, row, teams, soldier)),
      ...plan.added.map((row) => buildSoldier(testId, row, teams, null)),
    ])
    await removeUnusedTeams(testId, rows)
  })
}

async function syncTeams(testId: string, rows: PreviewRow[]): Promise<Team[]> {
  const teams = await database.teams.where('testId').equals(testId).toArray()
  for (const [teamName, company] of collectTeamCompanies(rows)) {
    const team = findTeam(teams, teamName)
    if (!team) teams.push(await addTeam(testId, teamName, company))
    else if (team.company !== company) await database.teams.update(team.id, { company })
  }
  return teams
}

async function addTeam(testId: string, name: string, company: string): Promise<Team> {
  const team = { id: createId(), testId, name, company }
  await database.teams.add(team)
  return team
}

async function removeUnusedTeams(testId: string, rows: PreviewRow[]): Promise<void> {
  const teamNamesInFile = new Set(collectTeamCompanies(rows).keys())
  const waves = await database.startWaves.where('testId').equals(testId).toArray()
  const startedTeamIds = new Set(getActiveWaves(waves).flatMap((wave) => wave.teamIds))
  await database.teams
    .where('testId')
    .equals(testId)
    .filter((team) => !teamNamesInFile.has(team.name) && !startedTeamIds.has(team.id))
    .delete()
}

function collectTeamCompanies(rows: PreviewRow[]): Map<string, string> {
  return new Map(rows.map((row) => [row.values.teamName.trim(), row.values.company.trim()]))
}

function buildSoldier(testId: string, row: PreviewRow, teams: Team[], existing: Soldier | null): Soldier {
  const { values } = row
  return {
    id: existing?.id ?? createId(),
    testId,
    bib: existing?.bib ?? null,
    name: normalizeSoldierName(values.name),
    teamId: findTeam(teams, values.teamName)?.id ?? '',
    gender: parseGender(values.genderText) ?? 'M',
    isPraying: parsePraying(values.prayingText),
    limitedFitnessLevel: parseLimitedFitnessLevel(values.limitedFitnessText),
    // Empty battalion or role cells (or no such columns) keep what was entered before.
    battalion: knownOrNull(parseBattalion(values.battalionText)) ?? existing?.battalion ?? null,
    roleType: knownOrNull(parseRoleType(values.roleText)) ?? existing?.roleType ?? null,
    // Results recorded before a new list keep their soldier.
    pushUps: existing?.pushUps ?? null,
    isPushUpsExempt: existing?.isPushUpsExempt ?? false,
    sprintSeconds: existing?.sprintSeconds ?? null,
    pullUps: existing?.pullUps ?? null,
    pressReps: existing?.pressReps ?? null,
    trapBarReps: existing?.trapBarReps ?? null,
    startWaveId: existing?.startWaveId ?? null,
    notes: existing?.notes ?? null,
    updatedAt: Date.now(),
  }
}

function knownOrNull<Value>(value: Value | null | 'unknown'): Value | null {
  return value === 'unknown' ? null : value
}
