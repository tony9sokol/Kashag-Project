import { openSpaceDatabase } from '../db/database'
import { getDeviceId } from '../db/deviceId'
import { trackLocalChanges } from '../sync/syncDatabase'
import { setSyncStatus } from '../sync/syncStatus'

// Opens the team's local database right away, so the app works with no reception, and
// starts syncing it with Firestore as soon as the phone can sign in. Firebase is loaded
// only here, after login, to keep the first screen fast.
export function connectSpace(spaceCode: string): void {
  const database = openSpaceDatabase(spaceCode)
  // From the first second: everything saved before the phone can sign in waits to be sent.
  trackLocalChanges(database)
  setSyncStatus('syncing')
  async function connect() {
    try {
      const [{ ensureSignedIn, getFirebase }, { createFirestoreRemote }, { startSync }, { keepClockMeasured }] =
        await Promise.all([
          import('../sync/firebase'),
          import('../sync/firestoreRemote'),
          import('../sync/syncDatabase'),
          import('../sync/clockProbe'),
        ])
      await ensureSignedIn()
      startSync(database, createFirestoreRemote(getFirebase().firestore, spaceCode), () => setSyncStatus('ready'))
      keepClockMeasured(getFirebase().firestore, spaceCode, getDeviceId())
      void connectResults()
    } catch (error) {
      console.error('Could not connect to the team, retrying when back online', error)
      window.addEventListener('online', () => void connect(), { once: true })
    }
  }

  // Showing results to cadets needs the phone registered as a team phone first. It is
  // separate from the sync, so a failure here never stops timing or naming.
  async function connectResults() {
    try {
      const [
        { getFirebase },
        { prepareResultsSpace, createFirestoreResultsWriter },
        { startPublishing },
        { deriveResultsToken },
      ] = await Promise.all([
        import('../sync/firebase'),
        import('../publish/firestoreResults'),
        import('../publish/publisher'),
        import('../publish/resultsLink'),
      ])
      const { auth, firestore } = getFirebase()
      const token = await deriveResultsToken(spaceCode)
      await prepareResultsSpace(firestore, spaceCode, auth.currentUser!.uid, token)
      startPublishing(database, createFirestoreResultsWriter(firestore, token))
    } catch (error) {
      console.error('Could not prepare the cadets results, retrying when back online', error)
      window.addEventListener('online', () => void connectResults(), { once: true })
    }
  }

  void connect()
}

export async function checkSpaceExists(spaceCode: string): Promise<boolean> {
  const { spaceExists } = await import('../sync/firebase')
  return spaceExists(spaceCode)
}
