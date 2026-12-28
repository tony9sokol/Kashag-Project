import { useState } from 'react'
import { renameCompany } from '../db/rosterEditing'
import type { Team } from '../db/schema'
import { ALL_COMPANIES, listCompanies } from './teamGrouping'

interface CompanyFilterProps {
  teams: Team[]
  company: string
  onChange: (company: string) => void
  // When given, a picked company can be renamed in one go (a list that said ארבל for א).
  rename?: { testId: string; isReadOnly: boolean }
}

export function CompanyFilter({ teams, company, onChange, rename }: CompanyFilterProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const canRename = rename && !rename.isReadOnly && company !== ALL_COMPANIES

  async function save() {
    if (!rename || draft === null) return
    const target = draft.trim()
    if (target && target !== company) {
      await renameCompany(rename.testId, company, target)
      onChange(target)
    }
    setDraft(null)
  }

  if (draft !== null)
    return (
      <form
        className="filter-row"
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        <span>פלוגה</span>
        <input
          aria-label="שם חדש לפלוגה"
          value={draft}
          list="company-names"
          autoComplete="off"
          autoFocus
          onChange={(event) => setDraft(event.target.value)}
        />
        <datalist id="company-names">
          {listCompanies(teams)
            .filter((each) => each !== company)
            .map((each) => (
              <option key={each} value={each} />
            ))}
        </datalist>
        <button type="submit" className="text-button">
          שמירה
        </button>
        <button type="button" className="text-button" onClick={() => setDraft(null)}>
          ביטול
        </button>
      </form>
    )

  return (
    <div className="filter-row">
      <label className="filter-label">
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
      {canRename && (
        <button
          type="button"
          className="text-button"
          aria-label={`שינוי שם פלוגה ${company}`}
          onClick={() => setDraft(company)}
        >
          שינוי שם
        </button>
      )}
    </div>
  )
}
