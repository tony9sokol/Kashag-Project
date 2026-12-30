import { useState, type FormEvent } from 'react'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/toast/toastContext'
import { renameCompany } from '../db/rosterEditing'
import type { Team } from '../db/schema'
import { ALL_COMPANIES, listCompanies } from './teamGrouping'

interface CompanyRenameProps {
  testId: string
  teams: Team[]
  // The company picked in the screen's filter.
  company: string
  onRenamed: (company: string) => void
  isReadOnly: boolean
}

// Renames a whole company in one go (a list that said ארבל for company א), once it is picked.
// Teams that then match teams already in that company join them.
export function CompanyRename({ testId, teams, company, onRenamed, isReadOnly }: CompanyRenameProps) {
  const showToast = useToast()
  const [draft, setDraft] = useState<string | null>(null)
  const companies = listCompanies(teams)
  // With one company there is nothing to pick, so that one is the one to rename.
  const renamed = company === ALL_COMPANIES && companies.length === 1 ? companies[0] : company
  const target = draft?.trim() ?? ''
  if (isReadOnly || renamed === ALL_COMPANIES) return null

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    await renameCompany(testId, renamed, target)
    if (company !== ALL_COMPANIES) onRenamed(target)
    showToast(`פלוגה ${renamed} היא עכשיו פלוגה ${target}`)
    setDraft(null)
  }

  return (
    <>
      <button
        type="button"
        className="button compact"
        aria-label={`שינוי שם פלוגה ${renamed}`}
        onClick={() => setDraft('')}
      >
        שינוי שם
      </button>
      {draft !== null && (
        <Sheet title={`שינוי שם פלוגה ${renamed}`} onClose={() => setDraft(null)}>
          <form className="form" onSubmit={(event) => void handleSubmit(event)}>
            <label className="form-field">
              <span>שם חדש</span>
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
            </label>
            <p className="hint-text">
              כל הצוותים של {renamed} עוברים לפלוגה החדשה. צוות שכבר קיים שם, באותו מספר, מתאחד איתו עם החיילים והתוצאות
              שלו.
            </p>
            <button type="submit" className="button primary" disabled={!target || target === renamed}>
              שמירה
            </button>
          </form>
        </Sheet>
      )}
    </>
  )
}
