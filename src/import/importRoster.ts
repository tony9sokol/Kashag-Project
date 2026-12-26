import { createId, database } from '../db/database'
import type { Soldier, Team } from '../db/schema'
import {
  allowedRoleType,
  allowedTestLevel,
  parseBattalion,
  parseGender,
  isPushUpsExemptText,
  parseLimitedFitnessLevel,
  parsePraying,
  parseTestLevel,
} from '../db/soldierValidation'
import { normalizeSoldierName } from '../db/soldiersRepository'
import { getActiveWaves } from '../db/timerSelectors'
import { planRosterReplacement } from './rosterReplacement'
import { findTeam, teamKeyOf, type TeamKey } from '../db/teamIdentity'
import { teamKeyOfRow } from './rowTeams'
import type { PreviewRow } from './validateRosterRows'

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
  for (const key of collectTeams(rows)) if (!findTeam(teams, key)) teams.push(await addTeam(testId, key))
  return teams
}

async function addTeam(testId: string, key: TeamKey): Promise<Team> {
  const team: Team = {
    id: createId(),
    testId,
    name: key.name.trim(),
    company: key.company.trim(),
    battalion: key.battalion ?? null,
  }
  await database.teams.add(team)
  return team
}

async function removeUnusedTeams(testId: string, rows: PreviewRow[]): Promise<void> {
  const teamsInFile = new Set(collectTeams(rows).map(teamKeyOf))
  const waves = await database.startWaves.where('testId').equals(testId).toArray()
  const startedTeamIds = new Set(getActiveWaves(waves).flatMap((wave) => wave.teamIds))
  await database.teams
    .where('testId')
    .equals(testId)
    .filter((team) => !teamsInFile.has(teamKeyOf(team)) && !startedTeamIds.has(team.id))
    .delete()
}

function collectTeams(rows: PreviewRow[]): TeamKey[] {
  return [...new Map(rows.map((row) => [teamKeyOf(teamKeyOfRow(row)), teamKeyOfRow(row)])).values()]
}

function buildSoldier(testId: string, row: PreviewRow, teams: Team[], existing: Soldier | null): Soldier {
  const { values } = row
  // Empty battalion or role cells (or no such columns) keep what was entered before.
  const battalion = knownOrNull(parseBattalion(values.battalionText)) ?? existing?.battalion ?? null
  const gender = parseGender(values.genderText) ?? 'M'
  const level = knownOrNull(parseTestLevel(values.levelText))
  return {
    id: existing?.id ?? createId(),
    testId,
    bib: existing?.bib ?? null,
    name: normalizeSoldierName(values.name),
    teamId: findTeam(teams, teamKeyOfRow(row))?.id ?? '',
    gender,
    isPraying: parsePraying(values.prayingText),
    limitedFitnessLevel: parseLimitedFitnessLevel(values.limitedFitnessText),
    battalion,
    // אלון and ארז are staff and גפן מובחר ב׳, whatever level the list gives. A soldier entered
    // with a role before levels keeps it until the list gives a level.
    testLevel: allowedTestLevel(battalion, gender, level ?? existing?.testLevel ?? null),
    roleType: level ? null : allowedRoleType(battalion, existing?.roleType ?? null),
    // Results recorded before a new list keep their soldier.
    pushUps: existing?.pushUps ?? null,
    // כ"מ 1+0 and 2+0 in the list are exempt from push-ups; otherwise a station's mark stays.
    isPushUpsExempt: isPushUpsExemptText(values.limitedFitnessText) || (existing?.isPushUpsExempt ?? false),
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
