import { createId, database } from '../db/database'
import type { Soldier, Team } from '../db/schema'
import { parseGender } from '../db/soldierValidation'
import { normalizeSoldierName } from '../db/soldiersRepository'
import { planRosterReplacement } from './rosterReplacement'
import { findTeam, type PreviewRow } from './validateRosterRows'

export async function replaceRoster(testId: string, rows: PreviewRow[]): Promise<void> {
  if (rows.some((row) => row.errors.length > 0)) throw new Error('Roster rows have errors')
  await database.transaction('rw', database.teams, database.soldiers, async () => {
    const teams = await ensureTeams(testId, rows)
    const soldiers = await database.soldiers.where('testId').equals(testId).toArray()
    const plan = planRosterReplacement(rows, teams, soldiers)
    await database.soldiers.bulkDelete(plan.removed.map((soldier) => soldier.id))
    await database.soldiers.bulkPut([
      ...plan.kept.map(({ row, soldier }) => buildSoldier(testId, row, teams, soldier)),
      ...plan.added.map((row) => buildSoldier(testId, row, teams, null)),
    ])
  })
}

async function ensureTeams(testId: string, rows: PreviewRow[]): Promise<Team[]> {
  const teams = await database.teams.where('testId').equals(testId).toArray()
  for (const row of rows) {
    if (findTeam(teams, row.values.teamName)) continue
    const team = { id: createId(), testId, name: row.values.teamName.trim(), company: row.values.company.trim() }
    await database.teams.add(team)
    teams.push(team)
  }
  return teams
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
    mark: values.mark || null,
    updatedAt: Date.now(),
  }
}
