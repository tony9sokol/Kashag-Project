import type { Team } from '../../db/schema'
import { isCompanyFullySelected, toggleCompanySelection, toggleTeamSelection } from './waveSelection'

interface CompanyChipRowProps {
  company: string
  companyTeams: Team[]
  selectedTeamIds: string[]
  onSelectionChange: (selectedTeamIds: string[]) => void
}

export function CompanyChipRow({ company, companyTeams, selectedTeamIds, onSelectionChange }: CompanyChipRowProps) {
  const isWholeCompanySelected = isCompanyFullySelected(selectedTeamIds, companyTeams)
  return (
    <div className="chip-list company-row">
      <button
        type="button"
        aria-pressed={isWholeCompanySelected}
        className={isWholeCompanySelected ? 'chip company selected' : 'chip company'}
        onClick={() => onSelectionChange(toggleCompanySelection(selectedTeamIds, companyTeams))}
      >
        {company}
      </button>
      {companyTeams.map((team) => (
        <button
          key={team.id}
          type="button"
          aria-pressed={selectedTeamIds.includes(team.id)}
          className={selectedTeamIds.includes(team.id) ? 'chip selected' : 'chip'}
          onClick={() => onSelectionChange(toggleTeamSelection(selectedTeamIds, team.id))}
        >
          {team.name}
        </button>
      ))}
    </div>
  )
}
