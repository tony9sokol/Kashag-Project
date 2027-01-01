import { openSpaceDatabase } from '../db/database'
import { getDeviceId } from '../db/deviceId'
import { trackLocalChanges } from '../sync/syncDatabase'
import { isPermissionDenied } from '../sync/permissionDenied'
import { setSyncStatus } from '../sync/syncStatus'
import type { Login } from './login'

// How often a phone that is in use checks that its password still works.
const RECHECK_MILLISECONDS = 10 * 60 * 1000

// Opens the team's local database right away, so the app works with no reception, and
// starts syncing it with Firestore as soon as the phone can sign in. Firebase is loaded
// only here, after login, to keep the first screen fast.
export function connectSpace(login: Login, onPasswordReplaced: () => void): void {
  const { space: spaceCode, role } = login
  const database = openSpaceDatabase(spaceCode)
  // From the first second: everything saved before the phone can sign in waits to be sent.
  trackLocalChanges(database)
  setSyncStatus('syncing')
  async function connect() {
    try {
      const [
        { ensureSignedIn, getFirebase, registerPhone },
        { createFirestoreRemote },
        { startSync },
        { keepClockMeasured },
      ] = await Promise.all([
        import('../sync/firebase'),
        import('../sync/firestoreRemote'),
        import('../sync/syncDatabase'),
        import('../sync/clockProbe'),
      ])
      await ensureSignedIn()
      await registerPhone(login)
      const { firestore } = getFirebase()
      const recheck = createPasswordCheck(() => registerPhone(login), onPasswordReplaced)
      startSync(database, createFirestoreRemote(firestore, spaceCode, role, recheck), () => setSyncStatus('ready'))
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') recheck()
      })
      window.setInterval(recheck, RECHECK_MILLISECONDS)
      // Timing, and showing results to cadets, are the staff's.
      if (role !== 'staff') return
      keepClockMeasured(firestore, spaceCode, getDeviceId())
      void connectResults()
    } catch (error) {
      if (isPermissionDenied(error)) return onPasswordReplaced()
      console.error('Could not connect to the team, retrying when back online', error)
      window.addEventListener('online', () => void connect(), { once: true })
    }
  }

  // Showing results to cadets is separate from the sync, so a failure here
  // never stops timing or naming.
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
      const { firestore } = getFirebase()
      const token = await deriveResultsToken(spaceCode)
      await prepareResultsSpace(firestore, spaceCode, token)
      startPublishing(database, createFirestoreResultsWriter(firestore, token))
    } catch (error) {
      console.error('Could not prepare the cadets results, retrying when back online', error)
      window.addEventListener('online', () => void connectResults(), { once: true })
    }
  }

  void connect()
}

// Registers the phone again, one check at a time, and reports when the server refuses its
// password. A refusal for another reason, or no reception, changes nothing.
export function createPasswordCheck(register: () => Promise<void>, onPasswordReplaced: () => void): () => void {
  let isChecking = false
  return () => {
    if (isChecking || !navigator.onLine) return
    isChecking = true
    register()
      .catch((error: unknown) => {
        if (isPermissionDenied(error)) onPasswordReplaced()
      })
      .finally(() => {
        isChecking = false
      })
  }
}

export async function findLogin(password: string): Promise<Login | null> {
  const firebase = await import('../sync/firebase')
  return firebase.findLogin(password)
}
