import type { Soldier } from '../db/schema'
import type { SyncedRecord } from './remote'

// What a commander may change on a soldier: what the names and strength screens enter. The
// same list is in firestore.rules, which is what enforces it.
export const COMMANDER_FIELDS = [
  'bib',
  'gender',
  'testLevel',
  'isPraying',
  'startWaveId',
  'pushUps',
  'isPushUpsExempt',
  'sprintSeconds',
  'pullUps',
  'pressReps',
  'trapBarReps',
  'updatedAt',
] as const satisfies ReadonlyArray<keyof Soldier>

export function pickCommanderFields(record: SyncedRecord): Record<string, unknown> {
  return Object.fromEntries(
    COMMANDER_FIELDS.filter((field) => record[field] !== undefined).map((field) => [field, record[field]]),
  )
}
