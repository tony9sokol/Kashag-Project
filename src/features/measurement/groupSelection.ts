export function toggleGroupSelection(selectedGroupNames: string[], groupName: string): string[] {
  return selectedGroupNames.includes(groupName)
    ? selectedGroupNames.filter((selectedName) => selectedName !== groupName)
    : [...selectedGroupNames, groupName]
}

export function areAllGroupsSelected(selectedGroupNames: string[], waitingGroupNames: string[]): boolean {
  return waitingGroupNames.every((groupName) => selectedGroupNames.includes(groupName))
}

export function toggleAllGroupsSelection(selectedGroupNames: string[], waitingGroupNames: string[]): string[] {
  return areAllGroupsSelected(selectedGroupNames, waitingGroupNames) ? [] : [...waitingGroupNames]
}

export function getSelectedGroupsInOrder(selectedGroupNames: string[], waitingGroupNames: string[]): string[] {
  return waitingGroupNames.filter((groupName) => selectedGroupNames.includes(groupName))
}
