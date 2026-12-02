import { collection, doc, onSnapshot, writeBatch, type Firestore } from 'firebase/firestore'
import type { Remote, RemoteChange, SyncedRecord } from './remote'

// Firestore allows up to 500 writes in one batch.
const BATCH_SIZE = 450

export function createFirestoreRemote(firestore: Firestore, spaceCode: string): Remote {
  return {
    write(changes) {
      for (let start = 0; start < changes.length; start += BATCH_SIZE) {
        const batch = writeBatch(firestore)
        for (const change of changes.slice(start, start + BATCH_SIZE)) addToBatch(batch, firestore, spaceCode, change)
        // Not awaited: the promise only settles when the server answers, and the change is
        // already saved on the phone and queued by Firestore.
        batch.commit().catch((error: unknown) => console.error('Sync write failed', error))
      }
    },
    subscribe(table, notify) {
      let hasConfirmedList = false
      return onSnapshot(
        collection(firestore, 'spaces', spaceCode, table),
        { includeMetadataChanges: true },
        (snapshot) => {
          const changes = snapshot
            .docChanges({ includeMetadataChanges: true })
            .filter((change) => !change.doc.metadata.hasPendingWrites)
            .map((change) => ({
              table,
              id: change.doc.id,
              value: change.type === 'removed' ? null : ({ ...change.doc.data(), id: change.doc.id } as SyncedRecord),
            }))
          const isFirstServerList = !snapshot.metadata.fromCache && !hasConfirmedList
          if (isFirstServerList) hasConfirmedList = true
          const confirmedIds = isFirstServerList ? new Set(snapshot.docs.map((document) => document.id)) : null
          if (changes.length > 0 || confirmedIds) notify({ changes, confirmedIds })
        },
        (error) => console.error('Sync listener failed', error),
      )
    },
  }
}

function addToBatch(
  batch: ReturnType<typeof writeBatch>,
  firestore: Firestore,
  spaceCode: string,
  change: RemoteChange,
): void {
  const reference = doc(firestore, 'spaces', spaceCode, change.table, change.id)
  if (change.value) batch.set(reference, change.value)
  else batch.delete(reference)
}
