import type { RemoteChange, SyncedTable } from './remote'

// Changes made on this phone that the server has not confirmed yet. Kept in localStorage,
// written right after each save, so they survive closing the app and are sent once the
// phone can reach the server. Only the latest change of each record is kept.
export interface Outbox {
  put(changes: RemoteChange[]): void
  list(): RemoteChange[]
  has(table: SyncedTable, id: string): boolean
  // Removes a change once the server confirmed it, unless a newer one replaced it.
  acknowledge(change: RemoteChange): void
}

type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function createOutbox(
  storage: KeyValueStorage | null,
  storageKey: string,
  onCountChange?: (count: number) => void,
): Outbox {
  const entries = new Map<string, RemoteChange>(load(storage, storageKey).map((change) => [keyOf(change), change]))
  onCountChange?.(entries.size)
  const save = () => {
    onCountChange?.(entries.size)
    if (!storage) return
    try {
      if (entries.size === 0) storage.removeItem(storageKey)
      else storage.setItem(storageKey, JSON.stringify([...entries.values()]))
    } catch (error) {
      console.error('Could not save the changes waiting to be sent', error)
    }
  }
  return {
    put(changes) {
      for (const change of changes) {
        const isNew = change.isNew || (change.value !== null && entries.get(keyOf(change))?.isNew)
        entries.set(keyOf(change), isNew ? { ...change, isNew } : change)
      }
      save()
    },
    list: () => [...entries.values()],
    has: (table, id) => entries.has(`${table}/${id}`),
    acknowledge(change) {
      const pending = entries.get(keyOf(change))
      if (!pending || serializeChange(pending) !== serializeChange(change)) return
      entries.delete(keyOf(change))
      save()
    },
  }
}

export function outboxKeyFor(databaseName: string): string {
  return `kashag.outbox.${databaseName}`
}

export function browserStorage(): KeyValueStorage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function serializeChange(change: RemoteChange): string {
  return JSON.stringify(change.value)
}

function keyOf(change: RemoteChange): string {
  return `${change.table}/${change.id}`
}

function load(storage: KeyValueStorage | null, storageKey: string): RemoteChange[] {
  try {
    const text = storage?.getItem(storageKey)
    const parsed: unknown = text ? JSON.parse(text) : []
    return Array.isArray(parsed) ? (parsed as RemoteChange[]) : []
  } catch {
    return []
  }
}
