import { useState } from 'react'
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
  const [from, setFrom] = useState(company || companies[0] || '')
  const [to, setTo] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  if (isReadOnly || companies.length === 0) return null
  if (!isOpen)
    return (
      <button
        type="button"
        className="small-button company-rename-toggle"
        onClick={() => {
          setFrom(company || companies[0])
          setTo('')
          setMessage(null)
          setIsOpen(true)
        }}
      >
        שינוי שם פלוגה
      </button>
    )

  async function save() {
    const fromTeams = teams.filter((team) => team.company === from).length
    const result = await renameCompany(testId, from, to)
    if (result.error) {
      setMessage(result.error)
      return
    }
    setMessage(`פלוגה ${from} (${fromTeams} צוותים) היא עכשיו פלוגה ${to.trim()}`)
    setTo('')
  }

  return (
    <div className="company-rename card-inset" role="group" aria-label="שינוי שם פלוגה">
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
      {message && (
        <p className="hint-text" role="status">
          {message}
        </p>
      )}
      <div className="form-pair">
        <button
          type="button"
          className="wide-button"
          disabled={!to.trim() || to.trim() === from}
          onClick={() => void save()}
        >
          שינוי
        </button>
        <button type="button" className="wide-button secondary" onClick={() => setIsOpen(false)}>
          סגירה
        </button>
      </div>
    </div>
  )
}
