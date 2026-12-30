import {
  deleteDoc,
  doc,
  getDocFromServer,
  serverTimestamp,
  setDoc,
  type Firestore,
  Timestamp,
} from 'firebase/firestore'
import { bestClockSync, clockSyncFrom, saveClockSync, type ClockSync } from '../lib/sharedClock'
import { CLOCK_PROBE_PREFIX } from './remote'

const SAMPLES = 3
const SAMPLE_TIMEOUT_MILLISECONDS = 5000
// A measurement over a slower round trip than this says too little to keep.
const MAXIMUM_ACCURACY_MILLISECONDS = 1500
const REMEASURE_MILLISECONDS = 10 * 60 * 1000

// Measures this phone's clock against the server's: writes a server-stamped probe and reads
// the stamp back. The probe sits in startWaves (the rules allow only the synced tables) under
// an id the sync skips, and is deleted right after.
export async function measureClockOffset(firestore: Firestore, spaceCode: string, deviceId: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return
  const probe = doc(firestore, 'spaces', spaceCode, 'startWaves', `${CLOCK_PROBE_PREFIX}${deviceId}`)
  const samples: ClockSync[] = []
  try {
    for (let index = 0; index < SAMPLES; index++) {
      const sentAt = Date.now()
      const isConfirmed = await withTimeout(setDoc(probe, { testId: CLOCK_PROBE_PREFIX, at: serverTimestamp() }))
      if (!isConfirmed) break
      const confirmedAt = Date.now()
      const stamp = (await getDocFromServer(probe)).get('at') as unknown
      if (stamp instanceof Timestamp) samples.push(clockSyncFrom(sentAt, confirmedAt, stamp.toMillis()))
    }
  } catch (error) {
    console.error('Could not measure the clock', error)
  }
  void deleteDoc(probe).catch(() => {})
  const best = bestClockSync(samples)
  if (best && best.accuracyMilliseconds <= MAXIMUM_ACCURACY_MILLISECONDS) saveClockSync(best)
}

// Measures now, again every few minutes, and whenever reception comes back.
export function keepClockMeasured(firestore: Firestore, spaceCode: string, deviceId: string): void {
  const measure = () => void measureClockOffset(firestore, spaceCode, deviceId)
  measure()
  window.setInterval(measure, REMEASURE_MILLISECONDS)
  window.addEventListener('online', measure)
}

async function withTimeout(promise: Promise<void>): Promise<boolean> {
  let timeoutId = 0
  const timeout = new Promise<boolean>((resolve) => {
    timeoutId = window.setTimeout(() => resolve(false), SAMPLE_TIMEOUT_MILLISECONDS)
  })
  try {
    return await Promise.race([promise.then(() => true), timeout])
  } finally {
    window.clearTimeout(timeoutId)
  }
}
