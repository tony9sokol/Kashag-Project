export const SYNCED_TABLES = ['tests', 'teams', 'soldiers', 'startWaves', 'finishes'] as const

// Clock measurements (src/sync/clockProbe.ts) are written under ids with this prefix; the
// sync never copies them to the phone.
export const CLOCK_PROBE_PREFIX = 'clock-probe-'

export type SyncedTable = (typeof SYNCED_TABLES)[number]

export type SyncedRecord = Record<string, unknown> & { id: string }

export interface RemoteChange {
  table: SyncedTable
  id: string
  value: SyncedRecord | null
  // The record was created on this phone and the server has not confirmed it yet.
  isNew?: boolean
}

export interface RemoteSnapshot {
  changes: RemoteChange[]
  // Every id the server holds for the table, sent once the server confirmed the full table.
  // Local records missing from it were deleted on another device while this one was away.
  confirmedIds: Set<string> | null
}

export interface Remote {
  // Sends changes; saving never waits for it. The promise settles when the server confirmed
  // them, which can be much later with no reception.
  write(changes: RemoteChange[]): Promise<void>
  subscribe(table: SyncedTable, onSnapshot: (snapshot: RemoteSnapshot) => void): () => void
}
