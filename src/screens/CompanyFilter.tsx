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
  const companies = listCompanies(teams)
  // With one company there is nothing to pick, so that one is the one to rename.
  const renamed = company === ALL_COMPANIES && companies.length === 1 ? companies[0] : company
  const canRename = rename && !rename.isReadOnly && renamed !== ALL_COMPANIES

  async function save() {
    if (!rename || draft === null) return
    const target = draft.trim()
    if (target && target !== renamed) {
      await renameCompany(rename.testId, renamed, target)
      if (company !== ALL_COMPANIES) onChange(target)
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
          {companies
            .filter((each) => each !== renamed)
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
          {companies.map((companyName) => (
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
          aria-label={`שינוי שם פלוגה ${renamed}`}
          onClick={() => setDraft(renamed)}
        >
          שינוי שם
        </button>
      )}
    </div>
  )
}
