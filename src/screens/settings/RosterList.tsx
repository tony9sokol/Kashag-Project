import { useState } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { EmptyState } from '../../components/EmptyState'
import { Icon } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import { removeSoldier } from '../../db/rosterEditing'
import type { Soldier, StartWave, Team } from '../../db/schema'
import { describeSoldierDetails, describeSoldierMarks } from '../../db/soldierValidation'
import { CompanyFilter } from '../CompanyFilter'
import { CompanyRename } from '../CompanyRename'
import { ALL_COMPANIES, filterSoldiersByCompany, findTeamLabel, groupByTeam, listCompanies } from '../teamGrouping'
import { EditSoldierForm } from './EditSoldierForm'

interface RosterListProps {
  testId: string
  soldiers: Soldier[]
  teams: Team[]
  waves?: StartWave[]
  isReadOnly: boolean
}

export function RosterList({ testId, soldiers, teams, waves, isReadOnly }: RosterListProps) {
  const [query, setQuery] = useState('')
  const [chosenCompany, setCompany] = useState(ALL_COMPANIES)
  // A company that was just renamed is not there to filter by any more.
  const company = listCompanies(teams).includes(chosenCompany) ? chosenCompany : ALL_COMPANIES
  const [openSoldierId, setOpenSoldierId] = useState<string | null>(null)
  const labelOf = (soldier: Soldier) => findTeamLabel(teams, soldier.teamId)
  const words = query.trim().split(/\s+/)
  const shown = filterSoldiersByCompany(soldiers, teams, company)
    .filter((soldier) => words.every((word) => `${soldier.name} ${labelOf(soldier)}`.includes(word)))
    .sort(
      (first, second) =>
        labelOf(first).localeCompare(labelOf(second), 'he', { numeric: true }) ||
        first.name.localeCompare(second.name, 'he'),
    )
  const repeatedNames = findRepeatedNames(soldiers)
  const openSoldier = soldiers.find((soldier) => soldier.id === openSoldierId)

  return (
    <>
      <label className="search-box">
        <Icon name="search" size={20} />
        <input
          type="search"
          aria-label="חיפוש חייל"
          placeholder="חיפוש שם, צוות או פלוגה"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>
      <div className="company-tools">
        {listCompanies(teams).length > 1 && <CompanyFilter teams={teams} company={company} onChange={setCompany} />}
        <CompanyRename testId={testId} teams={teams} company={company} onRenamed={setCompany} isReadOnly={isReadOnly} />
      </div>
      {shown.length > 0 && <p className="hint-text">{shown.length === 1 ? 'רשום אחד' : `${shown.length} רשומים`}</p>}
      {shown.length === 0 && <EmptyState message="אין חייל כזה ברשימה." />}
      <ul className="group-list" aria-label="רשומים">
        {groupByTeam(shown, (soldier) => soldier.teamId).map(({ teamId, items }) => (
          <li key={teamId}>
            <h3 className="group-heading">
              <span>{findTeamLabel(teams, teamId)}</span>
              <span>{items.length}</span>
            </h3>
            <ul className="row-list">
              {items.map((soldier) => (
                <li key={soldier.id}>
                  <button type="button" className="row" onClick={() => setOpenSoldierId(soldier.id)}>
                    <span className="row-text">
                      <span className="row-title">{soldier.name}</span>
                      <span className="detail-text">
                        {[...describeRecord(soldier), ...(repeatedNames.has(soldier.name) ? ['שם כפול'] : [])].join(
                          ' · ',
                        )}
                      </span>
                      {soldier.notes && <span className="detail-text">{soldier.notes}</span>}
                    </span>
                    <Icon name="forward" size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      {openSoldier && (
        <Sheet title={openSoldier.name} onClose={() => setOpenSoldierId(null)}>
          {isReadOnly ? (
            <dl className="detail-list">
              <Detail label="צוות" value={labelOf(openSoldier)} />
              <Detail label="מין" value={openSoldier.gender === 'F' ? 'בת' : 'בן'} />
              <Detail label="סימונים" value={describeSoldierMarks(openSoldier).join(', ')} />
              <Detail label="גדוד ורמה" value={describeSoldierDetails(openSoldier).join(', ')} />
              <Detail label="הערות" value={openSoldier.notes ?? ''} />
              <Detail label="מספר סיום" value={openSoldier.bib === null ? '' : String(openSoldier.bib)} />
            </dl>
          ) : (
            <>
              <p className="hint-text">{describeResults(openSoldier).join(' · ')}</p>
              <EditSoldierForm
                soldier={openSoldier}
                teams={teams}
                waves={waves}
                onClose={() => setOpenSoldierId(null)}
              />
              <p className="hint-text">
                {openSoldier.bib === null
                  ? 'הסרה מוחקת את החייל/ת מהרשימה, יחד עם תוצאות הכוח.'
                  : `הסרה מוחקת את החייל/ת מהרשימה, יחד עם תוצאות הכוח. מספר ${openSoldier.bib} יישאר בלי שם.`}
              </p>
              <ConfirmButton
                label="הסרה מהרשימה"
                ariaLabel={`הסרת ${openSoldier.name}`}
                confirmationLabel={openSoldier.bib === null ? 'להסיר?' : `להסיר? יש מספר ${openSoldier.bib}`}
                onConfirm={() => {
                  setOpenSoldierId(null)
                  void removeSoldier(openSoldier.id)
                }}
                isDanger
              />
            </>
          )}
        </Sheet>
      )}
    </>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  if (value === '') return null
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function describeRecord(soldier: Soldier): string[] {
  return [soldier.gender === 'F' ? 'בת' : 'בן', ...describeSoldierMarks(soldier), ...describeSoldierDetails(soldier)]
}

// In the window, so a repeated name shows which record holds what.
function describeResults({ bib, isPushUpsExempt, pushUps }: Soldier): string[] {
  const number = bib === null ? 'בלי מספר' : `מספר ${bib}`
  if (isPushUpsExempt) return [number, 'פטור משכיבות']
  return typeof pushUps === 'number' ? [number, `${pushUps} שכיבות`] : [number]
}

function findRepeatedNames(soldiers: Soldier[]): Set<string> {
  const names = soldiers.map((soldier) => soldier.name)
  return new Set(names.filter((name, index) => names.indexOf(name) !== index))
}
