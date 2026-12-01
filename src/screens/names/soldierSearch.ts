import type { Soldier } from '../../db/schema'
import { normalizeSoldierName } from '../../db/soldiersRepository'

export function findSuggestions(soldiers: Soldier[], query: string): Soldier[] {
  const normalizedQuery = normalizeSoldierName(query)
  return soldiers
    .filter((soldier) => soldier.name.includes(normalizedQuery))
    .sort((first, second) => compareSuggestions(first, second, normalizedQuery))
}

export function findUniqueExactMatch(soldiers: Soldier[], query: string): Soldier | null {
  const normalizedQuery = normalizeSoldierName(query)
  const matches = soldiers.filter((soldier) => soldier.name === normalizedQuery)
  return matches.length === 1 ? matches[0] : null
}

function compareSuggestions(first: Soldier, second: Soldier, query: string): number {
  return (
    rankByNumber(first) - rankByNumber(second) ||
    rankByMatch(first, query) - rankByMatch(second, query) ||
    first.name.localeCompare(second.name, 'he')
  )
}

function rankByNumber(soldier: Soldier): number {
  return soldier.bib === null ? 0 : 1
}

function rankByMatch(soldier: Soldier, query: string): number {
  return soldier.name.startsWith(query) ? 0 : 1
}
