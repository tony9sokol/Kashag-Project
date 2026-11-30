import { createGroup, type Group } from './group'

export const GROUP_LIST_STORAGE_KEY = 'runTimer.groups'

export function parseStoredGroups(storedValue: unknown): Group[] | null {
  if (!Array.isArray(storedValue)) return null
  const groups = storedValue.map(parseStoredGroup)
  return groups.every((group) => group !== null) ? groups : null
}

function parseStoredGroup(storedItem: unknown): Group | null {
  if (typeof storedItem === 'string') return createGroup(storedItem)
  if (!isGroup(storedItem)) return null
  return { name: storedItem.name, runnerNames: storedItem.runnerNames }
}

function isGroup(value: unknown): value is Group {
  if (typeof value !== 'object' || value === null) return false
  const { name, runnerNames } = value as Record<string, unknown>
  return typeof name === 'string' && Array.isArray(runnerNames) && runnerNames.every((runnerName) => typeof runnerName === 'string')
}
