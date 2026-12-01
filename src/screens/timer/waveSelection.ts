import { MARK_OPTIONS } from '../../db/soldierValidation'
import type { Team } from '../../db/schema'
import { listCompanies, teamsOfCompany } from '../teamGrouping'

export function toggleSelection(selectedValues: string[], value: string): string[] {
  return selectedValues.includes(value)
    ? selectedValues.filter((selectedValue) => selectedValue !== value)
    : [...selectedValues, value]
}

export function isCompanyFullySelected(selectedTeamIds: string[], companyTeams: Team[]): boolean {
  return companyTeams.length > 0 && companyTeams.every((team) => selectedTeamIds.includes(team.id))
}

export function toggleCompanySelection(selectedTeamIds: string[], companyTeams: Team[]): string[] {
  const companyTeamIds = companyTeams.map((team) => team.id)
  const withoutCompany = selectedTeamIds.filter((teamId) => !companyTeamIds.includes(teamId))
  return isCompanyFullySelected(selectedTeamIds, companyTeams) ? withoutCompany : [...withoutCompany, ...companyTeamIds]
}

export function buildWaveLabel(selectedTeams: Team[], allTeams: Team[], selectedMarks: string[]): string {
  return [...describeTeams(selectedTeams, allTeams), ...describeMarks(selectedMarks)].join(', ')
}

function describeTeams(selectedTeams: Team[], allTeams: Team[]): string[] {
  const selectedIds = selectedTeams.map((team) => team.id)
  return listCompanies(selectedTeams).flatMap((company) => {
    const companyTeams = teamsOfCompany(allTeams, company)
    if (isCompanyFullySelected(selectedIds, companyTeams)) return [company]
    return teamsOfCompany(selectedTeams, company).map((team) => team.name)
  })
}

function describeMarks(selectedMarks: string[]): string[] {
  return MARK_OPTIONS.filter((option) => selectedMarks.includes(option.value)).map((option) => option.label)
}

export function findMarkLabel(mark: string): string {
  return MARK_OPTIONS.find((option) => option.value === mark)?.label ?? mark
}
