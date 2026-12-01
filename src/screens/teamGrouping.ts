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
