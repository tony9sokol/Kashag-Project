import type { Team } from '../../db/schema'
import { listCompanies, teamsOfCompany } from '../teamGrouping'

export function toggleTeamSelection(selectedTeamIds: string[], teamId: string): string[] {
  return selectedTeamIds.includes(teamId)
    ? selectedTeamIds.filter((selectedId) => selectedId !== teamId)
    : [...selectedTeamIds, teamId]
}

export function isCompanyFullySelected(selectedTeamIds: string[], companyTeams: Team[]): boolean {
  return companyTeams.length > 0 && companyTeams.every((team) => selectedTeamIds.includes(team.id))
}

export function toggleCompanySelection(selectedTeamIds: string[], companyTeams: Team[]): string[] {
  const companyTeamIds = companyTeams.map((team) => team.id)
  const withoutCompany = selectedTeamIds.filter((teamId) => !companyTeamIds.includes(teamId))
  return isCompanyFullySelected(selectedTeamIds, companyTeams) ? withoutCompany : [...withoutCompany, ...companyTeamIds]
}

export function buildWaveLabel(selectedTeams: Team[], allTeams: Team[]): string {
  const selectedIds = selectedTeams.map((team) => team.id)
  const labelParts = listCompanies(selectedTeams).flatMap((company) => {
    const companyTeams = teamsOfCompany(allTeams, company)
    if (isCompanyFullySelected(selectedIds, companyTeams)) return [company]
    return teamsOfCompany(selectedTeams, company).map((team) => team.name)
  })
  return labelParts.join(', ')
}
