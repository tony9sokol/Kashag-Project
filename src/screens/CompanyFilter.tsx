import type { Team } from '../db/schema'
import { ALL_COMPANIES, listCompanies } from './teamGrouping'

interface CompanyFilterProps {
  teams: Team[]
  company: string
  onChange: (company: string) => void
}

export function CompanyFilter({ teams, company, onChange }: CompanyFilterProps) {
  return (
    <label className="filter-row">
      <span>פלוגה</span>
      <select value={company} onChange={(event) => onChange(event.target.value)}>
        <option value={ALL_COMPANIES}>כל הפלוגות</option>
        {listCompanies(teams).map((companyName) => (
          <option key={companyName} value={companyName}>
            {companyName}
          </option>
        ))}
      </select>
    </label>
  )
}
