import { ConfirmButton } from '../../components/ConfirmButton'
import { useToast } from '../../components/toast/toastContext'
import type { Team } from '../../db/schema'
import { removeTeam } from '../../db/teamsRepository'

interface TeamRowProps {
  team: Team
  isReadOnly: boolean
  onEdit: () => void
}

export function TeamRow({ team, isReadOnly, onEdit }: TeamRowProps) {
  const showToast = useToast()

  async function handleRemove() {
    const result = await removeTeam(team)
    if (!result.isSaved) showToast('יש חיילים בצוות הזה. מעבירים או מוחקים אותם קודם.', 'error')
  }

  return (
    <li className="list-row">
      <span>
        <b>צוות {team.name}</b> <span className="hint-text">· פלוגה {team.company}</span>
      </span>
      {!isReadOnly && (
        <span className="row-actions">
          <button type="button" className="small-button" onClick={onEdit} aria-label={`עריכת צוות ${team.name}`}>
            עריכה
          </button>
          <ConfirmButton
            label="מחיקה"
            confirmationLabel="למחוק?"
            onConfirm={() => void handleRemove()}
            isDanger
            className="small-button"
          />
        </span>
      )}
    </li>
  )
}
