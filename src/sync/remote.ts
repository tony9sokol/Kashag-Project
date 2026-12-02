export const SYNCED_TABLES = ['tests', 'teams', 'soldiers', 'startWaves', 'finishes'] as const

export type SyncedTable = (typeof SYNCED_TABLES)[number]

export type SyncedRecord = Record<string, unknown> & { id: string }

export interface RemoteChange {
  table: SyncedTable
  id: string
  value: SyncedRecord | null
}

export interface RemoteSnapshot {
  changes: RemoteChange[]
  // Every id the server holds for the table, sent once the server confirmed the full table.
  // Local records missing from it were deleted on another device while this one was away.
  confirmedIds: Set<string> | null
}

export interface Remote {
  // Sends changes without waiting for the server, so saving never blocks on reception.
  write(changes: RemoteChange[]): void
  subscribe(table: SyncedTable, onSnapshot: (snapshot: RemoteSnapshot) => void): () => void
}
