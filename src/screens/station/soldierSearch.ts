import type { Soldier } from '../../db/schema'
import { normalizeSoldierName } from '../../db/soldiersRepository'

export const MINIMUM_SEARCH_LENGTH = 2
const MAXIMUM_SUGGESTIONS = 8

export function isSearchable(query: string): boolean {
  return normalizeSoldierName(query).length >= MINIMUM_SEARCH_LENGTH
}

export function findSuggestions(soldiers: Soldier[], query: string): Soldier[] {
  const normalizedQuery = normalizeSoldierName(query)
  if (!isSearchable(query)) return []
  return soldiers
    .filter((soldier) => soldier.name.includes(normalizedQuery))
    .sort(
      (first, second) =>
        rankMatch(first, normalizedQuery) - rankMatch(second, normalizedQuery) ||
        first.name.localeCompare(second.name, 'he'),
    )
    .slice(0, MAXIMUM_SUGGESTIONS)
}

export function findUniqueExactMatch(soldiers: Soldier[], query: string): Soldier | null {
  const normalizedQuery = normalizeSoldierName(query)
  const matches = soldiers.filter((soldier) => soldier.name === normalizedQuery)
  return matches.length === 1 ? matches[0] : null
}

export function parseStationValue(text: string): number | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  const value = Number(trimmed)
  return Number.isFinite(value) && value >= 0 ? value : null
}

function rankMatch(soldier: Soldier, query: string): number {
  return soldier.name.startsWith(query) ? 0 : 1
}
