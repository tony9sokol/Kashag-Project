import type { Soldier, Team } from '../db/schema'
import { normalizeSoldierName } from '../db/soldiersRepository'
import { findTeam } from '../db/teamIdentity'
import { teamKeyOfRow } from './rowTeams'
import type { PreviewRow } from './validateRosterRows'

export interface RosterReplacementPlan {
  kept: Array<{ row: PreviewRow; soldier: Soldier }>
  added: PreviewRow[]
  removed: Soldier[]
}

export function planRosterReplacement(rows: PreviewRow[], teams: Team[], soldiers: Soldier[]): RosterReplacementPlan {
  const kept: RosterReplacementPlan['kept'] = []
  const added: PreviewRow[] = []
  for (const row of rows) {
    const soldier = findMatchingSoldier(row, teams, soldiers)
    if (soldier) kept.push({ row, soldier })
    else added.push(row)
  }
  const keptIds = new Set(kept.map(({ soldier }) => soldier.id))
  return { kept, added, removed: soldiers.filter((soldier) => !keptIds.has(soldier.id)) }
}

// The same soldier: same name in the same team. A soldier whose team's company or battalion
// was corrected in the new file is still the same soldier when only one has that name in a
// team with that number, so their number and results stay.
function findMatchingSoldier(row: PreviewRow, teams: Team[], soldiers: Soldier[]): Soldier | undefined {
  const name = normalizeSoldierName(row.values.name)
  const team = findTeam(teams, teamKeyOfRow(row))
  const exact = team && soldiers.find((soldier) => soldier.teamId === team.id && soldier.name === name)
  if (exact) return exact
  const sameNumberTeamIds = new Set(
    teams.filter((candidate) => candidate.name === row.values.teamName.trim()).map((candidate) => candidate.id),
  )
  const moved = soldiers.filter((soldier) => sameNumberTeamIds.has(soldier.teamId) && soldier.name === name)
  return moved.length === 1 ? moved[0] : undefined
}
