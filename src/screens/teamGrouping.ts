import type { Soldier, Team } from '../db/schema'

export const ALL_COMPANIES = ''

export function listCompanies(teams: Team[]): string[] {
  return [...new Set(teams.map((team) => team.company))].sort((first, second) => first.localeCompare(second, 'he'))
}

export function teamsOfCompany(teams: Team[], company: string): Team[] {
  return teams.filter((team) => team.company === company)
}

export function filterSoldiersByCompany(soldiers: Soldier[], teams: Team[], company: string): Soldier[] {
  if (company === ALL_COMPANIES) return soldiers
  const teamIds = new Set(teamsOfCompany(teams, company).map((team) => team.id))
  return soldiers.filter((soldier) => teamIds.has(soldier.teamId))
}

export function findTeamName(teams: Team[], teamId: string): string {
  return teams.find((team) => team.id === teamId)?.name ?? ''
}

// "פלוגה א · צוות 11"; the shared team of runners added without one has a name of its own.
export function findTeamLabel(teams: Team[], teamId: string): string {
  const team = teams.find((other) => other.id === teamId)
  if (!team) return ''
  const teamPart = /^\d/.test(team.name) ? `צוות ${team.name}` : team.name
  const companyPart = team.company.length <= 2 ? `פלוגה ${team.company}` : team.company
  return `${companyPart} · ${teamPart}`
}

// Splits a list that is already in team order into its teams, keeping that order.
export function groupByTeam<Item>(
  items: Item[],
  teamIdOf: (item: Item) => string,
): Array<{ teamId: string; items: Item[] }> {
  const groups = new Map<string, Item[]>()
  for (const item of items) groups.set(teamIdOf(item), [...(groups.get(teamIdOf(item)) ?? []), item])
  return [...groups].map(([teamId, teamItems]) => ({ teamId, items: teamItems }))
}
