import { useState, type FormEvent } from 'react'
import { Sheet } from '../components/Sheet'
import { useToast } from '../components/toast/toastContext'
import { renameCompany } from '../db/rosterEditing'
import type { Team } from '../db/schema'
import { ALL_COMPANIES, listCompanies } from './teamGrouping'

interface CompanyRenameProps {
  testId: string
  teams: Team[]
  // The company picked in the screen's filter, offered first.
  company?: string
  isReadOnly: boolean
}

// Renames a whole company in one go (a list that said ארבל for company א). Teams that then
// match teams already in that company join them.
export function CompanyRename({ testId, teams, company = ALL_COMPANIES, isReadOnly }: CompanyRenameProps) {
  const companies = listCompanies(teams)
  const [isOpen, setIsOpen] = useState(false)
  if (isReadOnly || companies.length === 0) return null
  return (
    <>
      <button type="button" className="button compact" onClick={() => setIsOpen(true)}>
        שינוי שם פלוגה
      </button>
      {isOpen && (
        <Sheet title="שינוי שם פלוגה" onClose={() => setIsOpen(false)}>
          <RenameForm
            testId={testId}
            teams={teams}
            companies={companies}
            initialCompany={companies.includes(company) ? company : companies[0]}
            onRenamed={() => setIsOpen(false)}
          />
        </Sheet>
      )}
    </>
  )
}

interface RenameFormProps {
  testId: string
  teams: Team[]
  companies: string[]
  initialCompany: string
  onRenamed: () => void
}

function RenameForm({ testId, teams, companies, initialCompany, onRenamed }: RenameFormProps) {
  const showToast = useToast()
  const [from, setFrom] = useState(initialCompany)
  const [to, setTo] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const teamCount = teams.filter((team) => team.company === from).length
    const result = await renameCompany(testId, from, to)
    if (result.error) {
      setError(result.error)
      return
    }
    const movedTeams = teamCount === 1 ? 'צוות אחד' : `${teamCount} צוותים`
    showToast(`פלוגה ${from} (${movedTeams}) היא עכשיו פלוגה ${to.trim()}`)
    onRenamed()
  }

  return (
    <form className="form" aria-label="שינוי שם פלוגה" onSubmit={(event) => void handleSubmit(event)}>
      <div className="form-pair">
        <label className="form-field">
          <span>פלוגה</span>
          <select aria-label="פלוגה לשינוי" value={from} onChange={(event) => setFrom(event.target.value)}>
            {companies.map((each) => (
              <option key={each} value={each}>
                {each}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          <span>שם חדש</span>
          <input
            aria-label="שם חדש לפלוגה"
            value={to}
            list="rename-companies"
            autoComplete="off"
            onChange={(event) => setTo(event.target.value)}
          />
          <datalist id="rename-companies">
            {companies
              .filter((each) => each !== from)
              .map((each) => (
                <option key={each} value={each} />
              ))}
          </datalist>
        </label>
      </div>
      <p className="hint-text">
        כל הצוותים של {from} עוברים לפלוגה החדשה. צוות שכבר קיים שם, באותו מספר, מתאחד איתו עם החיילים והתוצאות שלו.
      </p>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="button primary" disabled={!to.trim() || to.trim() === from}>
        שינוי
      </button>
    </form>
  )
}
