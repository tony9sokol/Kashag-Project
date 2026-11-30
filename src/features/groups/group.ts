export const MAXIMUM_GROUP_COUNT = 20

export interface Group {
  name: string
  runnerNames: string[]
}

export function createGroup(groupName: string): Group {
  return { name: groupName.trim(), runnerNames: [] }
}

export function getGroupNames(groups: Group[]): string[] {
  return groups.map((group) => group.name)
}

export function canAddGroup(groups: Group[], groupName: string): boolean {
  return groups.length < MAXIMUM_GROUP_COUNT && isGroupNameAvailable(groups, groupName)
}

export function canRenameGroup(groups: Group[], groupName: string, newGroupName: string): boolean {
  const otherGroups = groups.filter((group) => group.name !== groupName)
  return newGroupName.trim() !== groupName && isGroupNameAvailable(otherGroups, newGroupName)
}

export function parseRunnerNames(text: string): string[] {
  const trimmedNames = text.split('\n').map((line) => line.trim())
  return [...new Set(trimmedNames.filter((name) => name !== ''))]
}

export function formatRunnerNames(runnerNames: string[]): string {
  return runnerNames.join('\n')
}

function isGroupNameAvailable(groups: Group[], groupName: string): boolean {
  const trimmedName = groupName.trim()
  return trimmedName !== '' && !getGroupNames(groups).includes(trimmedName)
}
