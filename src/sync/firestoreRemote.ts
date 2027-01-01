import {
  collection,
  doc,
  getDocFromServer,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'
import type { Role } from '../space/login'
import { pickCommanderFields } from './commanderFields'
import { isPermissionDenied } from './permissionDenied'
import type { Remote, RemoteChange, SyncedRecord } from './remote'

// Firestore allows up to 500 writes in one batch.
const BATCH_SIZE = 450

// onDenied runs when the server refuses a read or a write: the password may have been replaced.
export function createFirestoreRemote(
  firestore: Firestore,
  space: string,
  role: Role = 'staff',
  onDenied: () => void = () => {},
): Remote {
  const reportDenied = (error: unknown) => {
    if (isPermissionDenied(error)) onDenied()
  }
  return {
    async write(changes) {
      try {
        await (role === 'commander'
          ? writeAsCommander(firestore, space, changes)
          : writeInBatches(firestore, space, changes))
      } catch (error) {
        reportDenied(error)
        throw error
      }
    },
    subscribe(table, notify) {
      let hasConfirmedList = false
      return onSnapshot(
        collection(firestore, 'spaces', space, table),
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
        (error) => {
          console.error('Sync listener failed', error)
          reportDenied(error)
        },
      )
    },
  }
}

async function writeInBatches(firestore: Firestore, space: string, changes: RemoteChange[]): Promise<void> {
  const commits: Array<Promise<void>> = []
  for (let start = 0; start < changes.length; start += BATCH_SIZE) {
    const batch = writeBatch(firestore)
    for (const change of changes.slice(start, start + BATCH_SIZE)) {
      const reference = doc(firestore, 'spaces', space, change.table, change.id)
      if (change.value) batch.set(reference, change.value)
      else batch.delete(reference)
    }
    // Settles only when the server answers; the change is already saved on the phone.
    commits.push(batch.commit())
  }
  await Promise.all(commits)
}

// A commander's change sends only the fields commanders may change, so an older copy of the
// soldier on this phone never undoes, or is refused because of, what the staff changed. Each
// change goes on its own: one that is refused does not hold back the others.
async function writeAsCommander(firestore: Firestore, space: string, changes: RemoteChange[]): Promise<void> {
  const results = await Promise.allSettled(changes.map((change) => writeOneAsCommander(firestore, space, change)))
  const refused = results.find((result) => result.status === 'rejected')
  if (refused) throw refused.reason
}

async function writeOneAsCommander(firestore: Firestore, space: string, change: RemoteChange): Promise<void> {
  const reference = doc(firestore, 'spaces', space, change.table, change.id)
  const { value } = change
  if (value && change.isNew) {
    try {
      return await setDoc(reference, value)
    } catch (error) {
      // Already added, and the staff changed it since: only this phone's fields are sent.
      if (!isPermissionDenied(error) || change.table !== 'soldiers') throw error
    }
  }
  if (!value || change.table !== 'soldiers') throw new Error(`Commanders cannot change ${change.table}`)
  try {
    await updateDoc(reference, pickCommanderFields(value))
  } catch (error) {
    // The staff removed the soldier meanwhile: there is nothing left to change.
    if (!(await getDocFromServer(reference)).exists()) return
    throw error
  }
}
