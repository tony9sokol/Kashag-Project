import { collection, deleteDoc, doc, onSnapshot, setDoc, type Firestore } from 'firebase/firestore'
import type { PublishedResultsWriter } from './publisher'
import type { PublishedTest } from './publishedResults'

// results/{token} holds the space id, readable only by the security rules, which use it to
// check that a writer is a staff phone of the team. results/{token}/tests/{testId} is the cadets' copy.
export async function prepareResultsSpace(firestore: Firestore, spaceCode: string, token: string) {
  await setDoc(doc(firestore, 'results', token), { spaceCode })
}

export function createFirestoreResultsWriter(firestore: Firestore, token: string): PublishedResultsWriter {
  const reference = (testId: string) => doc(firestore, 'results', token, 'tests', testId)
  return {
    put(test) {
      setDoc(reference(test.id), test).catch((error: unknown) => console.error('Publishing results failed', error))
    },
    remove(testId) {
      deleteDoc(reference(testId)).catch((error: unknown) => console.error('Hiding results failed', error))
    },
  }
}

export function watchPublishedTests(
  firestore: Firestore,
  token: string,
  onChange: (tests: PublishedTest[]) => void,
  onError: (error: unknown) => void,
): () => void {
  return onSnapshot(
    collection(firestore, 'results', token, 'tests'),
    (snapshot) => onChange(snapshot.docs.map((document) => document.data() as PublishedTest)),
    onError,
  )
}
