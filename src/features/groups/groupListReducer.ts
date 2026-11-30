import { canAddGroup, canRenameGroup, createGroup, type Group } from './group'

export type GroupListAction =
  | { type: 'groupAdded'; groupName: string }
  | { type: 'groupRemoved'; groupName: string }
  | { type: 'groupMovedUp'; groupName: string }
  | { type: 'groupRenamed'; groupName: string; newGroupName: string }
  | { type: 'runnerNamesReplaced'; groupName: string; runnerNames: string[] }

export function groupListReducer(groups: Group[], action: GroupListAction): Group[] {
  switch (action.type) {
    case 'groupAdded':
      return canAddGroup(groups, action.groupName) ? [...groups, createGroup(action.groupName)] : groups
    case 'groupRemoved':
      return groups.filter((group) => group.name !== action.groupName)
    case 'groupMovedUp':
      return moveGroupUp(groups, action.groupName)
    case 'groupRenamed':
      return renameGroup(groups, action.groupName, action.newGroupName)
    case 'runnerNamesReplaced':
      return updateGroup(groups, action.groupName, (group) => ({ ...group, runnerNames: action.runnerNames }))
  }
}

export function createEmptyGroupList(): Group[] {
  return []
}

function renameGroup(groups: Group[], groupName: string, newGroupName: string): Group[] {
  if (!canRenameGroup(groups, groupName, newGroupName)) return groups
  return updateGroup(groups, groupName, (group) => ({ ...group, name: newGroupName.trim() }))
}

function updateGroup(groups: Group[], groupName: string, update: (group: Group) => Group): Group[] {
  return groups.map((group) => (group.name === groupName ? update(group) : group))
}

function moveGroupUp(groups: Group[], groupName: string): Group[] {
  const index = groups.findIndex((group) => group.name === groupName)
  if (index <= 0) return groups
  const reordered = [...groups]
  reordered[index - 1] = groups[index]
  reordered[index] = groups[index - 1]
  return reordered
}
