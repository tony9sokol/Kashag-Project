import { createId, database } from '../db/database'
import type { Team } from '../db/schema'
import { parseBibText, parseGender } from '../db/soldierValidation'
import { addSoldiers, type SoldierInput } from '../db/soldiersRepository'
import { findTeam, type PreviewRow } from './validateRosterRows'

export async function importRosterRows(testId: string, previewRows: PreviewRow[]): Promise<number> {
  const validRows = previewRows.filter((row) => row.errors.length === 0)
  await database.transaction('rw', database.teams, database.soldiers, async () => {
    const teams = await ensureTeams(testId, validRows)
    await addSoldiers(
      testId,
      validRows.map((row) => toSoldierInput(row, teams)),
    )
  })
  return validRows.length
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

function toSoldierInput(row: PreviewRow, teams: Team[]): SoldierInput {
  const { values } = row
  return {
    bib: parseBibText(values.bibText),
    name: values.name,
    teamId: findTeam(teams, values.teamName)?.id ?? '',
    gender: parseGender(values.genderText) ?? 'M',
    track: null,
    mark: values.mark || null,
  }
}
