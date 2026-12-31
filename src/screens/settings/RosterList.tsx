import { Fragment, useState } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { removeSoldier } from '../../db/rosterEditing'
import type { Soldier, StartWave, Team } from '../../db/schema'
import { describeSoldierDetails, describeSoldierMarks } from '../../db/soldierValidation'
import { CompanyFilter } from '../CompanyFilter'
import { ALL_COMPANIES, filterSoldiersByCompany, listCompanies } from '../teamGrouping'
import { EditSoldierForm } from './EditSoldierForm'

interface RosterListProps {
  testId: string
  soldiers: Soldier[]
  teams: Team[]
  waves?: StartWave[]
  isReadOnly: boolean
}

// The list by team (company, then team number), and by name within a team.
export function RosterList({ testId, soldiers, teams, waves, isReadOnly }: RosterListProps) {
  const [company, setCompany] = useState(ALL_COMPANIES)
  const [editingId, setEditingId] = useState<string | null>(null)
  const groups = groupByTeam(filterSoldiersByCompany(soldiers, teams, company), teams)
  const shownCount = groups.reduce((sum, group) => sum + group.soldiers.length, 0)
  const repeatedNames = findRepeatedNames(soldiers)
  const showCompany = listCompanies(teams).length > 1

  if (soldiers.length === 0) return <p className="hint-text">אין עדיין רשימה. מעלים קובץ או מוסיפים חיילים ידנית.</p>
  return (
    <>
      <CompanyFilter teams={teams} company={company} onChange={setCompany} rename={{ testId, isReadOnly }} />
      <ul className="plain-list" aria-label="רשומים">
        <li className="hint-text">{shownCount} רשומים</li>
        {groups.map(({ team, soldiers: members }) => (
          <Fragment key={team?.id ?? 'none'}>
            <li className="roster-team-heading">
              {team ? `צוות ${team.name}${showCompany ? ` · פלוגה ${team.company}` : ''}` : 'בלי צוות'}
            </li>
            {members.map((soldier) =>
              editingId === soldier.id ? (
                <li key={soldier.id} className="list-row editing-row">
                  <EditSoldierForm soldier={soldier} teams={teams} waves={waves} onClose={() => setEditingId(null)} />
                </li>
              ) : (
                <li key={soldier.id} className="list-row">
                  <span className="roster-name">
                    {soldier.name}
                    {soldier.notes && <span className="roster-notes">{soldier.notes}</span>}
                  </span>
                  <span className="roster-row-actions">
                    <span className="hint-text roster-team">
                      {[
                        soldier.gender === 'F' ? 'בת' : 'בן',
                        ...describeSoldierMarks(soldier),
                        ...describeSoldierDetails(soldier),
                        ...(repeatedNames.has(soldier.name) ? ['שם כפול'] : []),
                      ].join(' · ')}
                    </span>
                    {!isReadOnly && (
                      <>
                        <button
                          type="button"
                          className="small-button"
                          aria-label={`עריכת ${soldier.name}`}
                          onClick={() => setEditingId(soldier.id)}
                        >
                          עריכה
                        </button>
                        <ConfirmButton
                          className="small-button danger"
                          label="הסרה"
                          ariaLabel={`הסרת ${soldier.name}`}
                          confirmationLabel={soldier.bib === null ? 'להסיר?' : `להסיר? יש מספר ${soldier.bib}`}
                          onConfirm={() => void removeSoldier(soldier.id)}
                        />
                      </>
                    )}
                  </span>
                </li>
              ),
            )}
          </Fragment>
        ))}
      </ul>
    </>
  )
}

function groupByTeam(soldiers: Soldier[], teams: Team[]): Array<{ team: Team | undefined; soldiers: Soldier[] }> {
  const byTeam = new Map<string, Soldier[]>()
  for (const soldier of soldiers) byTeam.set(soldier.teamId, [...(byTeam.get(soldier.teamId) ?? []), soldier])
  return [...byTeam]
    .map(([teamId, members]) => ({
      team: teams.find((team) => team.id === teamId),
      soldiers: members.sort((first, second) => first.name.localeCompare(second.name, 'he')),
    }))
    .sort(
      (first, second) =>
        (first.team?.company ?? '').localeCompare(second.team?.company ?? '', 'he') ||
        (first.team?.name ?? '').localeCompare(second.team?.name ?? '', 'he', { numeric: true }),
    )
}

function findRepeatedNames(soldiers: Soldier[]): Set<string> {
  const counts = new Map<string, number>()
  for (const soldier of soldiers) counts.set(soldier.name, (counts.get(soldier.name) ?? 0) + 1)
  return new Set([...counts].filter(([, count]) => count > 1).map(([name]) => name))
}
