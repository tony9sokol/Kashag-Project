import type { CombatField } from '../../db/combatRepository'
import type { CombatEvent } from '../../scoring/combat/combatTables'

export type CellKind = 'reps' | 'time'

const MAXIMUM_REPS = 150

export const COMBAT_CELLS: Array<{ event: Exclude<CombatEvent, 'run'>; field: CombatField; kind: CellKind }> = [
  { event: 'sprint', field: 'sprintSeconds', kind: 'time' },
  { event: 'pullUps', field: 'pullUps', kind: 'reps' },
  { event: 'press', field: 'pressReps', kind: 'reps' },
  { event: 'trapBar', field: 'trapBarReps', kind: 'reps' },
]

export function parseCell(kind: CellKind, text: string): number | null | 'invalid' {
  const trimmed = text.trim()
  if (trimmed === '') return null
  if (kind === 'reps') {
    if (!/^\d+$/.test(trimmed)) return 'invalid'
    const reps = Number(trimmed)
    return reps > MAXIMUM_REPS ? 'invalid' : reps
  }
  const match = /^(\d{1,2}):(\d{2})$/.exec(trimmed) ?? /^(\d{0,2})(\d{2})$/.exec(trimmed.padStart(2, '0'))
  if (!match) return 'invalid'
  const minutes = Number(match[1] || 0)
  const seconds = Number(match[2])
  return seconds >= 60 || minutes > 8 ? 'invalid' : minutes * 60 + seconds
}
