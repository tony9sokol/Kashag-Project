import { TwoStepButton } from '../../../shared/TwoStepButton'
import type { Group } from '../group'

interface GroupCardHeaderProps {
  group: Group
  canMoveUp: boolean
  onMoveUp: () => void
  onStartRename: () => void
  onRemove: () => void
}

export function GroupCardHeader({ group, canMoveUp, onMoveUp, onStartRename, onRemove }: GroupCardHeaderProps) {
  return (
    <div className="group-card-header">
      <bdi className="group-card-name">{group.name}</bdi>
      <span className="group-card-actions">
        <button type="button" disabled={!canMoveUp} onClick={onMoveUp} aria-label={`הזזת ${group.name} למעלה`}>
          ▲
        </button>
        <button type="button" onClick={onStartRename} aria-label={`שינוי שם ${group.name}`}>
          שינוי שם
        </button>
        <TwoStepButton
          label="מחיקה"
          confirmationLabel="למחוק?"
          onConfirm={onRemove}
          isDanger
          className="small-button"
        />
      </span>
    </div>
  )
}
