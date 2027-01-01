import { initializeApp } from 'firebase/app'
import { getAuth, signInAnonymously, type Auth } from 'firebase/auth'
import {
  doc,
  getDocFromServer,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  serverTimestamp,
  setDoc,
  type Firestore,
} from 'firebase/firestore'

import type { Login } from '../space/login'
import { firebaseConfig } from './firebaseConfig'
import { isPermissionDenied } from './permissionDenied'

interface FirebaseServices {
  auth: Auth
  firestore: Firestore
}

let services: FirebaseServices | null = null

export function getFirebase(): FirebaseServices {
  if (services) return services
  const app = initializeApp(firebaseConfig)
  services = {
    auth: getAuth(app),
    // The Firestore cache keeps changes made without reception and sends them later,
    // even if the app was closed in between.
    firestore: initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      ignoreUndefinedProperties: true,
    }),
  }
  return services
}

// Every phone signs in anonymously; the password it registers with is what gives access.
export async function ensureSignedIn(): Promise<void> {
  const { auth } = getFirebase()
  await auth.authStateReady()
  if (!auth.currentUser) await signInAnonymously(auth)
}

export async function findLogin(password: string): Promise<Login | null> {
  await ensureSignedIn()
  const { firestore } = getFirebase()
  try {
    const found = (await getDocFromServer(doc(firestore, 'passwords', password))).data()
    if (typeof found?.space !== 'string' || (found.role !== 'staff' && found.role !== 'commander')) return null
    return { space: found.space, role: found.role, password }
  } catch (error) {
    if (!isPermissionDenied(error)) throw error
    // The rules with passwords are not published yet: the team code still works.
    const space = await getDocFromServer(doc(firestore, 'spaces', password))
    return space.exists() ? { space: password, role: 'staff', password: null } : null
  }
}

// Records this phone's password in the team, which is what the rules check on every request.
// Rejected with permission-denied when the password was deleted. Waits while offline.
export async function registerPhone({ space, password }: Login): Promise<void> {
  const { auth, firestore } = getFirebase()
  await setDoc(doc(firestore, 'spaces', space, 'members', auth.currentUser!.uid), {
    ...(password !== null && { password }),
    joinedAt: serverTimestamp(),
  })
}
