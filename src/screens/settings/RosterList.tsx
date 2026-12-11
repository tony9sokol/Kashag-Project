import { useState } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { removeSoldier } from '../../db/rosterEditing'
import type { Soldier, Team } from '../../db/schema'
import { describeSoldierDetails, describeSoldierMarks } from '../../db/soldierValidation'
import { CompanyFilter } from '../CompanyFilter'
import { ALL_COMPANIES, filterSoldiersByCompany, findTeamName } from '../teamGrouping'

interface RosterListProps {
  soldiers: Soldier[]
  teams: Team[]
  isReadOnly: boolean
}

export function RosterList({ soldiers, teams, isReadOnly }: RosterListProps) {
  const [company, setCompany] = useState(ALL_COMPANIES)
  const visibleSoldiers = sortByName(filterSoldiersByCompany(soldiers, teams, company))

  if (soldiers.length === 0) return <p className="hint-text">אין עדיין רשימה. מעלים קובץ או מוסיפים חיילים ידנית.</p>
  return (
    <>
      <CompanyFilter teams={teams} company={company} onChange={setCompany} />
      <ul className="plain-list" aria-label="רשומים">
        <li className="hint-text">{visibleSoldiers.length} רשומים</li>
        {visibleSoldiers.map((soldier) => (
          <li key={soldier.id} className="list-row">
            <span className="roster-name">
              {soldier.name}
              {soldier.notes && <span className="roster-notes">{soldier.notes}</span>}
            </span>
            <span className="roster-row-actions">
              <span className="hint-text roster-team">
                צוות {findTeamName(teams, soldier.teamId)}
                {[...describeSoldierMarks(soldier), ...describeSoldierDetails(soldier)].map((mark) => ` · ${mark}`)}
              </span>
              {!isReadOnly && (
                <ConfirmButton
                  className="small-button danger"
                  label="הסרה"
                  ariaLabel={`הסרת ${soldier.name}`}
                  confirmationLabel={soldier.bib === null ? 'להסיר?' : `להסיר? יש מספר ${soldier.bib}`}
                  onConfirm={() => void removeSoldier(soldier.id)}
                />
              )}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

function sortByName(soldiers: Soldier[]): Soldier[] {
  return [...soldiers].sort((first, second) => first.name.localeCompare(second.name, 'he'))
}
