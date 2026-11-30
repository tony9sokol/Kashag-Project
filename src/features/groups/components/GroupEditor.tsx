import type { Group } from '../group'
import type { GroupListActions } from '../useGroupList'
import { GroupCard } from './GroupCard'
import { NewGroupForm } from './NewGroupForm'

interface GroupEditorProps {
  groups: Group[]
  actions: GroupListActions
  onClose: () => void
}

export function GroupEditor({ groups, actions, onClose }: GroupEditorProps) {
  return (
    <section className="group-editor" aria-label="עריכת קבוצות">
      <div className="card">
        <NewGroupForm groups={groups} addGroup={actions.addGroup} />
      </div>
      <ul className="group-card-list">
        {groups.map((group, index) => (
          <GroupCard key={group.name} group={group} groups={groups} canMoveUp={index > 0} actions={actions} />
        ))}
      </ul>
      <button type="button" className="wide-button" onClick={onClose}>
        סיום עריכה
      </button>
    </section>
  )
}
