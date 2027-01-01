import Dexie, { type Table, type Transaction } from 'dexie'
import type { RunTimerDatabase } from '../db/database'
import {
  CLOCK_PROBE_PREFIX,
  SYNCED_TABLES,
  type Remote,
  type RemoteChange,
  type RemoteSnapshot,
  type SyncedRecord,
  type SyncedTable,
} from './remote'
import { setPendingChangeCount } from './syncStatus'
import { browserStorage, createOutbox, outboxKeyFor, serializeChange, type Outbox } from './outbox'

// Every local save goes to the local database first. Right after it commits, the change is
// put in this phone's outbox (kept across restarts) and sent once the phone can reach the
// server; it leaves the outbox only when the server confirmed it. Changes are tracked from
// the moment the database opens, before the phone can sign in, so nothing recorded with no
// reception is lost. Each database also remembers the last value it knows the server holds
// for every record; a local change equal to it (including changes that just arrived from
// the server) is not sent again.
interface KnownValue {
  value: string
  sentFromHere: boolean
}

interface Tracking {
  outbox: Outbox
  onQueued: Set<() => void>
  stop: () => void
}

const knownServerValues = new WeakMap<RunTimerDatabase, Map<string, KnownValue>>()
const trackings = new WeakMap<RunTimerDatabase, Tracking>()
const pendingChanges = new WeakMap<Transaction, RemoteChange[]>()

// Starts recording this database's changes into the outbox. Call it as soon as the
// database opens; startSync calls it too if it was not called yet.
export function trackLocalChanges(database: RunTimerDatabase, outbox?: Outbox): Outbox {
  const existing = trackings.get(database)
  if (existing) return existing.outbox
  const tracking: Tracking = {
    outbox: outbox ?? createOutbox(browserStorage(), outboxKeyFor(database.name), setPendingChangeCount),
    onQueued: new Set(),
    stop: () => {},
  }
  const stops = SYNCED_TABLES.map((table) => watchLocalChanges(database, table, tracking))
  tracking.stop = () => stops.forEach((stop) => stop())
  trackings.set(database, tracking)
  return tracking.outbox
}

export function stopTrackingLocalChanges(database: RunTimerDatabase): void {
  trackings.get(database)?.stop()
  trackings.delete(database)
}

// onReady runs once, after every table's full list from the server is saved on the phone.
export function startSync(database: RunTimerDatabase, remote: Remote, onReady?: () => void): () => void {
  const outbox = trackLocalChanges(database)
  const tracking = trackings.get(database)!
  const inFlight = new Map<string, string>()
  let isStopped = false

  const flush = () => {
    if (isStopped) return
    const toSend = outbox
      .list()
      .filter((change) => inFlight.get(recordKey(change.table, change.id)) !== serializeChange(change))
    if (toSend.length === 0) return
    for (const change of toSend) inFlight.set(recordKey(change.table, change.id), serializeChange(change))
    remote.write(toSend).then(
      () => {
        for (const change of toSend) {
          outbox.acknowledge(change)
          if (inFlight.get(recordKey(change.table, change.id)) === serializeChange(change))
            inFlight.delete(recordKey(change.table, change.id))
        }
      },
      (error: unknown) => {
        console.error('Sync write failed, will retry', error)
        for (const change of toSend) inFlight.delete(recordKey(change.table, change.id))
      },
    )
  }

  tracking.onQueued.add(flush)
  const onOnline = () => flush()
  if (typeof window !== 'undefined') window.addEventListener('online', onOnline)
  flush()

  const confirmedTables = new Set<SyncedTable>()
  const stops = SYNCED_TABLES.map((table) =>
    remote.subscribe(table, (snapshot) => {
      void applyRemoteSnapshot(database, table, snapshot, outbox).then(() => {
        if (!snapshot.confirmedIds || confirmedTables.has(table)) return
        confirmedTables.add(table)
        if (confirmedTables.size === SYNCED_TABLES.length) onReady?.()
      })
    }),
  )
  return () => {
    isStopped = true
    tracking.onQueued.delete(flush)
    if (typeof window !== 'undefined') window.removeEventListener('online', onOnline)
    stops.forEach((stop) => stop())
  }
}

function watchLocalChanges(database: RunTimerDatabase, table: SyncedTable, tracking: Tracking): () => void {
  const localTable = tableOf(database, table)
  const send = (transaction: Transaction, change: RemoteChange) => {
    const known = knownValuesOf(database)
    const key = recordKey(change.table, change.id)
    const value = serialize(change.value)
    if (known.get(key)?.value === value) return
    known.set(key, { value, sentFromHere: true })
    queueChange(transaction, tracking, change)
  }
  const onCreating = function (_key: unknown, record: SyncedRecord, transaction: Transaction) {
    send(transaction, { table, id: record.id, value: cloneRecord(record), isNew: true })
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

function queueChange(transaction: Transaction, tracking: Tracking, change: RemoteChange): void {
  const queued = pendingChanges.get(transaction)
  if (queued) {
    queued.push(change)
    return
  }
  pendingChanges.set(transaction, [change])
  transaction.on('complete', () => {
    const changes = pendingChanges.get(transaction) ?? []
    pendingChanges.delete(transaction)
    if (changes.length === 0) return
    tracking.outbox.put(changes)
    tracking.onQueued.forEach((flush) => flush())
  })
}

export async function applyRemoteSnapshot(
  database: RunTimerDatabase,
  table: SyncedTable,
  snapshot: RemoteSnapshot,
  outbox?: Outbox,
): Promise<void> {
  const localTable = tableOf(database, table)
  const known = knownValuesOf(database)
  // A change this phone made that the server has not confirmed yet wins over the server's
  // older copy, so an unsent record is never removed or overwritten.
  const isPending = (id: string) => outbox?.has(table, id) === true
  const fromServer = snapshot.changes.filter((change) => !change.id.startsWith(CLOCK_PROBE_PREFIX))
  await database.transaction('rw', localTable, async () => {
    // The first read waits for a save already in progress to finish and reach the outbox.
    // Choosing before that would put the server's older copy over what was just entered.
    const localIds = (await localTable.toCollection().primaryKeys()) as string[]
    const changes = fromServer.filter((change) => !isPending(change.id))
    for (const change of changes)
      known.set(recordKey(table, change.id), { value: serialize(change.value), sentFromHere: false })
    const removedIds = changes.filter((change) => change.value === null).map((change) => change.id)
    const records = changes.flatMap((change) => (change.value ? [change.value] : []))
    if (removedIds.length > 0) await localTable.bulkDelete(removedIds)
    if (records.length > 0) await localTable.bulkPut(records)
    const { confirmedIds } = snapshot
    if (confirmedIds) {
      // A record this phone sent may be newer than the list, so only records known from
      // the server are treated as deleted elsewhere.
      const staleIds = localIds.filter(
        (id) => !confirmedIds.has(id) && !isPending(id) && known.get(recordKey(table, id))?.sentFromHere !== true,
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
