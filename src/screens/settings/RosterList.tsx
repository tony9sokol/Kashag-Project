import { useState } from 'react'
import type { Soldier, Team } from '../../db/schema'
import { describeSoldierMarks } from '../../db/soldierValidation'
import { CompanyFilter } from '../CompanyFilter'
import { ALL_COMPANIES, filterSoldiersByCompany, findTeamName } from '../teamGrouping'

interface RosterListProps {
  soldiers: Soldier[]
  teams: Team[]
}

export function RosterList({ soldiers, teams }: RosterListProps) {
  const [company, setCompany] = useState(ALL_COMPANIES)
  const visibleSoldiers = sortByName(filterSoldiersByCompany(soldiers, teams, company))

  if (soldiers.length === 0) return <p className="hint-text">אין עדיין רשימה. מעלים קובץ.</p>
  return (
    <>
      <CompanyFilter teams={teams} company={company} onChange={setCompany} />
      <ul className="plain-list" aria-label="רשומים">
        <li className="hint-text">{visibleSoldiers.length} רשומים</li>
        {visibleSoldiers.map((soldier) => (
          <li key={soldier.id} className="list-row">
            <span className="roster-name">{soldier.name}</span>
            <span className="hint-text roster-team">
              צוות {findTeamName(teams, soldier.teamId)}
              {describeSoldierMarks(soldier).map((mark) => ` · ${mark}`)}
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
