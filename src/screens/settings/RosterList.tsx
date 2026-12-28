import { useState } from 'react'
import { ConfirmButton } from '../../components/ConfirmButton'
import { removeSoldier } from '../../db/rosterEditing'
import type { Soldier, Team } from '../../db/schema'
import { describeSoldierDetails, describeSoldierMarks } from '../../db/soldierValidation'
import { CompanyFilter } from '../CompanyFilter'
import { CompanyRename } from '../CompanyRename'
import { ALL_COMPANIES, filterSoldiersByCompany } from '../teamGrouping'
import { EditSoldierForm } from './EditSoldierForm'

interface RosterListProps {
  testId: string
  soldiers: Soldier[]
  teams: Team[]
  isReadOnly: boolean
}

export function RosterList({ testId, soldiers, teams, isReadOnly }: RosterListProps) {
  const [company, setCompany] = useState(ALL_COMPANIES)
  const [editingId, setEditingId] = useState<string | null>(null)
  const visibleSoldiers = sortByName(filterSoldiersByCompany(soldiers, teams, company))
  const repeatedNames = findRepeatedNames(soldiers)

  if (soldiers.length === 0) return <p className="hint-text">אין עדיין רשימה. מעלים קובץ או מוסיפים חיילים ידנית.</p>
  return (
    <>
      <div className="roster-tools">
        <CompanyFilter teams={teams} company={company} onChange={setCompany} />
        <CompanyRename testId={testId} teams={teams} company={company} isReadOnly={isReadOnly} />
      </div>
      {repeatedNames.size > 0 && (
        <p className="roster-duplicates" role="status">
          {repeatedNames.size === 1 ? 'שם אחד מופיע' : `${repeatedNames.size} שמות מופיעים`} יותר מפעם אחת:{' '}
          {[...repeatedNames].join(', ')}. בודקים לפי הצוות והתוצאות ומסירים את הרשומה המיותרת.
        </p>
      )}
      <ul className="plain-list" aria-label="רשומים">
        <li className="hint-text">{visibleSoldiers.length} רשומים</li>
        {visibleSoldiers.map((soldier) =>
          editingId === soldier.id ? (
            <li key={soldier.id} className="list-row editing-row">
              <EditSoldierForm soldier={soldier} teams={teams} onClose={() => setEditingId(null)} />
            </li>
          ) : (
            <li key={soldier.id} className={`list-row ${repeatedNames.has(soldier.name) ? 'is-duplicate' : ''}`.trim()}>
              <span className="roster-name">
                {soldier.name}
                {repeatedNames.has(soldier.name) && <span className="duplicate-badge">שם כפול</span>}
                <span className="hint-text roster-team">{describeRow(soldier, teams).join(' · ')}</span>
                {soldier.notes && <span className="roster-notes">{soldier.notes}</span>}
              </span>
              {!isReadOnly && (
                <span className="roster-row-actions">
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
                </span>
              )}
            </li>
          ),
        )}
      </ul>
    </>
  )
}

// Everything that tells one soldier from another: team, company, marks, finish number and
// results so far, so a repeated name shows which record holds what.
function describeRow(soldier: Soldier, teams: Team[]): string[] {
  const team = teams.find((each) => each.id === soldier.teamId)
  const pushUps = soldier.isPushUpsExempt
    ? 'פטור משכיבות'
    : soldier.pushUps === null || soldier.pushUps === undefined
      ? null
      : `${soldier.pushUps} שכיבות`
  return [
    `צוות ${team?.name ?? ''}`,
    `פלוגה ${team?.company ?? ''}`,
    soldier.gender === 'F' ? 'בת' : 'בן',
    ...describeSoldierMarks(soldier),
    ...describeSoldierDetails({ ...soldier, battalion: soldier.battalion ?? team?.battalion ?? null }),
    soldier.bib === null ? 'בלי מספר' : `מספר ${soldier.bib}`,
    ...(pushUps ? [pushUps] : []),
  ]
}

function findRepeatedNames(soldiers: Soldier[]): Set<string> {
  const counts = new Map<string, number>()
  for (const soldier of soldiers) counts.set(soldier.name, (counts.get(soldier.name) ?? 0) + 1)
  return new Set([...counts].filter(([, count]) => count > 1).map(([name]) => name))
}

function sortByName(soldiers: Soldier[]): Soldier[] {
  return [...soldiers].sort((first, second) => first.name.localeCompare(second.name, 'he'))
}
