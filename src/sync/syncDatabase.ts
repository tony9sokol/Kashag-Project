import Dexie, { type Table, type Transaction } from 'dexie'
import type { RunTimerDatabase } from '../db/database'
import {
  SYNCED_TABLES,
  type Remote,
  type RemoteChange,
  type RemoteSnapshot,
  type SyncedRecord,
  type SyncedTable,
} from './remote'

// Every local save goes to the local database first and is sent to the remote after it
// commits, so saving never waits for reception. Each database remembers the last value it
// knows the server holds for every record; a local change equal to it (including changes
// that just arrived from the server) is not sent again.
interface KnownValue {
  value: string
  sentFromHere: boolean
}

const knownServerValues = new WeakMap<RunTimerDatabase, Map<string, KnownValue>>()
const pendingChanges = new WeakMap<Transaction, RemoteChange[]>()

// onReady runs once, after every table's full list from the server is saved on the phone.
export function startSync(database: RunTimerDatabase, remote: Remote, onReady?: () => void): () => void {
  const confirmedTables = new Set<SyncedTable>()
  const stops = SYNCED_TABLES.flatMap((table) => [
    watchLocalChanges(database, table, remote),
    remote.subscribe(table, (snapshot) => {
      void applyRemoteSnapshot(database, table, snapshot).then(() => {
        if (!snapshot.confirmedIds || confirmedTables.has(table)) return
        confirmedTables.add(table)
        if (confirmedTables.size === SYNCED_TABLES.length) onReady?.()
      })
    }),
  ])
  return () => stops.forEach((stop) => stop())
}

function watchLocalChanges(database: RunTimerDatabase, table: SyncedTable, remote: Remote): () => void {
  const localTable = tableOf(database, table)
  const send = (transaction: Transaction, change: RemoteChange) => {
    const known = knownValuesOf(database)
    const key = recordKey(change.table, change.id)
    const value = serialize(change.value)
    if (known.get(key)?.value === value) return
    known.set(key, { value, sentFromHere: true })
    queueChange(transaction, remote, change)
  }
  const onCreating = function (_key: unknown, record: SyncedRecord, transaction: Transaction) {
    send(transaction, { table, id: record.id, value: cloneRecord(record) })
  }
  const onUpdating = function (modifications: object, _key: unknown, record: SyncedRecord, transaction: Transaction) {
    send(transaction, { table, id: record.id, value: applyModifications(record, modifications) })
  }
  const onDeleting = function (key: unknown, record: SyncedRecord | undefined, transaction: Transaction) {
    send(transaction, { table, id: record?.id ?? String(key), value: null })
  }
  localTable.hook('creating', onCreating)
  localTable.hook('updating', onUpdating)
  localTable.hook('deleting', onDeleting)
  return () => {
    localTable.hook('creating').unsubscribe(onCreating)
    localTable.hook('updating').unsubscribe(onUpdating)
    localTable.hook('deleting').unsubscribe(onDeleting)
  }
}

function queueChange(transaction: Transaction, remote: Remote, change: RemoteChange): void {
  const queued = pendingChanges.get(transaction)
  if (queued) {
    queued.push(change)
    return
  }
  pendingChanges.set(transaction, [change])
  transaction.on('complete', () => {
    const changes = pendingChanges.get(transaction) ?? []
    pendingChanges.delete(transaction)
    if (changes.length > 0) remote.write(changes)
  })
}

export async function applyRemoteSnapshot(
  database: RunTimerDatabase,
  table: SyncedTable,
  snapshot: RemoteSnapshot,
): Promise<void> {
  const localTable = tableOf(database, table)
  const known = knownValuesOf(database)
  for (const change of snapshot.changes)
    known.set(recordKey(table, change.id), { value: serialize(change.value), sentFromHere: false })
  await database.transaction('rw', localTable, async () => {
    const removedIds = snapshot.changes.filter((change) => change.value === null).map((change) => change.id)
    const records = snapshot.changes.flatMap((change) => (change.value ? [change.value] : []))
    if (removedIds.length > 0) await localTable.bulkDelete(removedIds)
    if (records.length > 0) await localTable.bulkPut(records)
    const { confirmedIds } = snapshot
    if (confirmedIds) {
      const localIds = (await localTable.toCollection().primaryKeys()) as string[]
      // A record this phone sent may be newer than the list, so only records known from
      // the server are treated as deleted elsewhere.
      const staleIds = localIds.filter(
        (id) => !confirmedIds.has(id) && known.get(recordKey(table, id))?.sentFromHere !== true,
      )
      for (const id of staleIds) known.set(recordKey(table, id), { value: serialize(null), sentFromHere: false })
      if (staleIds.length > 0) await localTable.bulkDelete(staleIds)
    }
  })
}

function tableOf(database: RunTimerDatabase, table: SyncedTable): Table<SyncedRecord, string> {
  return database.table(table) as Table<SyncedRecord, string>
}

function applyModifications(record: SyncedRecord, modifications: object): SyncedRecord {
  const updated = cloneRecord(record)
  for (const [keyPath, value] of Object.entries(modifications)) Dexie.setByKeyPath(updated, keyPath, value)
  return updated
}

function cloneRecord(record: SyncedRecord): SyncedRecord {
  return structuredClone(record)
}

function knownValuesOf(database: RunTimerDatabase): Map<string, KnownValue> {
  let known = knownServerValues.get(database)
  if (!known) {
    known = new Map()
    knownServerValues.set(database, known)
  }
  return known
}

function recordKey(table: SyncedTable, id: string): string {
  return `${table}/${id}`
}

// Same content gives the same text whatever order the fields were written in.
function serialize(value: unknown): string {
  return JSON.stringify(value, (_key, field: unknown) =>
    field && typeof field === 'object' && !Array.isArray(field)
      ? Object.fromEntries(Object.entries(field).sort(([first], [second]) => first.localeCompare(second)))
      : field,
  )
}
