import type { GroupListActions } from '../useGroupList'
import { GroupEditorRow } from './GroupEditorRow'
import { NewGroupForm } from './NewGroupForm'

interface GroupEditorProps extends GroupListActions {
  groupNames: string[]
  onClose: () => void
}

export function GroupEditor({ groupNames, addGroup, removeGroup, moveGroupUp, onClose }: GroupEditorProps) {
  return (
    <section className="card group-editor" aria-label="עריכת קבוצות">
      <NewGroupForm groupNames={groupNames} addGroup={addGroup} />
      <ul className="group-editor-list">
        {groupNames.map((groupName, index) => (
          <GroupEditorRow
            key={groupName}
            groupName={groupName}
            canMoveUp={index > 0}
            onRemove={() => removeGroup(groupName)}
            onMoveUp={() => moveGroupUp(groupName)}
          />
        ))}
      </ul>
      <button type="button" className="wide-button" onClick={onClose}>
        סיום עריכה
      </button>
    </section>
  )
}
