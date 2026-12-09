import { openSpaceDatabase } from '../db/database'
import { setSyncStatus } from '../sync/syncStatus'

// Opens the team's local database right away, so the app works with no reception, and
// starts syncing it with Firestore as soon as the phone can sign in. Firebase is loaded
// only here, after login, to keep the first screen fast.
export function connectSpace(spaceCode: string): void {
  const database = openSpaceDatabase(spaceCode)
  setSyncStatus('syncing')
  async function connect() {
    try {
      const [{ ensureSignedIn, getFirebase }, { createFirestoreRemote }, { startSync }] = await Promise.all([
        import('../sync/firebase'),
        import('../sync/firestoreRemote'),
        import('../sync/syncDatabase'),
      ])
      await ensureSignedIn()
      startSync(database, createFirestoreRemote(getFirebase().firestore, spaceCode), () => setSyncStatus('ready'))
    } catch (error) {
      console.error('Could not connect to the team, retrying when back online', error)
      window.addEventListener('online', () => void connect(), { once: true })
    }
  }
  void connect()
}

export async function checkSpaceExists(spaceCode: string): Promise<boolean> {
  const { spaceExists } = await import('../sync/firebase')
  return spaceExists(spaceCode)
}
