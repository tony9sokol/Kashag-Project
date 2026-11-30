import { useState } from 'react'
import type { Group } from '../group'
import type { GroupListActions } from '../useGroupList'
import { GroupCardHeader } from './GroupCardHeader'
import { GroupRenameForm } from './GroupRenameForm'
import { RunnerNamesEditor } from './RunnerNamesEditor'

interface GroupCardProps {
  group: Group
  groups: Group[]
  canMoveUp: boolean
  actions: GroupListActions
}

export function GroupCard({ group, groups, canMoveUp, actions }: GroupCardProps) {
  const [isRenaming, setIsRenaming] = useState(false)

  function handleRename(newGroupName: string) {
    actions.renameGroup(group.name, newGroupName)
    setIsRenaming(false)
  }

  return (
    <li className="card group-card">
      {isRenaming ? (
        <GroupRenameForm
          groups={groups}
          groupName={group.name}
          onRename={handleRename}
          onCancel={() => setIsRenaming(false)}
        />
      ) : (
        <GroupCardHeader
          group={group}
          canMoveUp={canMoveUp}
          onMoveUp={() => actions.moveGroupUp(group.name)}
          onStartRename={() => setIsRenaming(true)}
          onRemove={() => actions.removeGroup(group.name)}
        />
      )}
      <RunnerNamesEditor
        groupName={group.name}
        runnerNames={group.runnerNames}
        onSave={(runnerNames) => actions.replaceRunnerNames(group.name, runnerNames)}
      />
    </li>
  )
}
