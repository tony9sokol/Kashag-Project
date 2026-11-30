export const MAXIMUM_GROUP_COUNT = 20

export type GroupListAction =
  | { type: 'groupAdded'; groupName: string }
  | { type: 'groupRemoved'; groupName: string }
  | { type: 'groupMovedUp'; groupName: string }

export function groupListReducer(groupNames: string[], action: GroupListAction): string[] {
  switch (action.type) {
    case 'groupAdded':
      return addGroup(groupNames, action.groupName)
    case 'groupRemoved':
      return groupNames.filter((groupName) => groupName !== action.groupName)
    case 'groupMovedUp':
      return moveGroupUp(groupNames, action.groupName)
  }
}

export function canAddGroup(groupNames: string[], groupName: string): boolean {
  const trimmedName = groupName.trim()
  return trimmedName !== '' && !groupNames.includes(trimmedName) && groupNames.length < MAXIMUM_GROUP_COUNT
}

export function parseStoredGroupNames(storedValue: unknown): string[] | null {
  if (!Array.isArray(storedValue)) return null
  return storedValue.every((item) => typeof item === 'string') ? storedValue : null
}

export function createEmptyGroupList(): string[] {
  return []
}

function addGroup(groupNames: string[], groupName: string): string[] {
  if (!canAddGroup(groupNames, groupName)) return groupNames
  return [...groupNames, groupName.trim()]
}

function moveGroupUp(groupNames: string[], groupName: string): string[] {
  const index = groupNames.indexOf(groupName)
  if (index <= 0) return groupNames
  const reordered = [...groupNames]
  reordered[index - 1] = groupName
  reordered[index] = groupNames[index - 1]
  return reordered
}
