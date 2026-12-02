import { initializeApp } from 'firebase/app'
import { getAuth, signInAnonymously, type Auth } from 'firebase/auth'
import {
  doc,
  getDocFromServer,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'

import { firebaseConfig } from './firebaseConfig'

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

// Every phone signs in anonymously; the team code in the data path is what gives access.
export async function ensureSignedIn(): Promise<void> {
  const { auth } = getFirebase()
  await auth.authStateReady()
  if (!auth.currentUser) await signInAnonymously(auth)
}

export async function spaceExists(spaceCode: string): Promise<boolean> {
  await ensureSignedIn()
  const space = await getDocFromServer(doc(getFirebase().firestore, 'spaces', spaceCode))
  return space.exists()
}
