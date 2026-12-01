import type { Soldier, Team } from '../db/schema'
import { normalizeSoldierName } from '../db/soldiersRepository'
import { findTeam, type PreviewRow } from './validateRosterRows'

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

function findMatchingSoldier(row: PreviewRow, teams: Team[], soldiers: Soldier[]): Soldier | undefined {
  const team = findTeam(teams, row.values.teamName)
  if (!team) return undefined
  const name = normalizeSoldierName(row.values.name)
  return soldiers.find((soldier) => soldier.teamId === team.id && soldier.name === name)
}
