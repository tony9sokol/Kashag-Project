import { ConfirmButton } from '../../components/ConfirmButton'
import { EmptyState } from '../../components/EmptyState'
import type { Soldier, Team } from '../../db/schema'
import { removeSoldier } from '../../db/soldiersRepository'
import { findTeamName } from '../teamGrouping'

interface SoldierListProps {
  soldiers: Soldier[]
  teams: Team[]
  isReadOnly: boolean
  onEdit: (soldier: Soldier) => void
}

export function SoldierList({ soldiers, teams, isReadOnly, onEdit }: SoldierListProps) {
  if (soldiers.length === 0) return <EmptyState message="אין רשומים עדיין." />
  return (
    <ul className="card plain-list" aria-label="רשומים">
      <li className="hint-text">{soldiers.length} רשומים</li>
      {sortByBibThenName(soldiers).map((soldier) => (
        <li key={soldier.id} className="list-row">
          <button type="button" className="row-main" disabled={isReadOnly} onClick={() => onEdit(soldier)}>
            <b className="bib">{soldier.bib ?? '—'}</b>
            <span>{soldier.name}</span>
            <span className="hint-text">
              {findTeamName(teams, soldier.teamId)}
              {soldier.mark ? ` · ${soldier.mark}` : ''}
            </span>
          </button>
          {!isReadOnly && (
            <ConfirmButton
              label="מחיקה"
              confirmationLabel="למחוק?"
              onConfirm={() => void removeSoldier(soldier)}
              isDanger
              className="small-button"
            />
          )}
        </li>
      ))}
    </ul>
  )
}

function sortByBibThenName(soldiers: Soldier[]): Soldier[] {
  return [...soldiers].sort(
    (first, second) =>
      (first.bib ?? Number.MAX_SAFE_INTEGER) - (second.bib ?? Number.MAX_SAFE_INTEGER) ||
      first.name.localeCompare(second.name, 'he'),
  )
}
