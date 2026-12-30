import { readStoredValue, writeStoredValue } from './storage'

// Phones time a run together (one starts, another records finishes), so their times must
// come from one clock. Each phone measures how far its own clock is from the server's and
// keeps that offset, also for later with no reception: a phone clock drifts by well under a
// second a day. Until a phone has measured once, it uses its own clock.
const STORAGE_KEY = 'kashag.clockSync'

export interface ClockSync {
  offsetMilliseconds: number
  // Half the round trip of the best measurement: the offset is right to within this.
  accuracyMilliseconds: number
  measuredAt: number
}

let current: ClockSync | null = readClockSync()
const listeners = new Set<() => void>()

export function sharedNow(): number {
  return Date.now() + (current?.offsetMilliseconds ?? 0)
}

export function getClockSync(): ClockSync | null {
  return current
}

export function saveClockSync(sync: ClockSync): void {
  current = sync
  writeStoredValue(STORAGE_KEY, sync)
  listeners.forEach((listener) => listener())
}

export function subscribeClockSync(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Picks the measurement with the shortest round trip, the one that says the most.
export function bestClockSync(samples: ClockSync[]): ClockSync | null {
  return samples.reduce<ClockSync | null>(
    (best, sample) => (best === null || sample.accuracyMilliseconds < best.accuracyMilliseconds ? sample : best),
    null,
  )
}

// The server stamped the write somewhere between sending it and its confirmation.
export function clockSyncFrom(sentAt: number, confirmedAt: number, serverTime: number): ClockSync {
  return {
    offsetMilliseconds: Math.round(serverTime - (sentAt + confirmedAt) / 2),
    accuracyMilliseconds: Math.round((confirmedAt - sentAt) / 2),
    measuredAt: confirmedAt,
  }
}

function readClockSync(): ClockSync | null {
  const stored = readStoredValue(STORAGE_KEY) as Partial<ClockSync> | null
  return stored && typeof stored.offsetMilliseconds === 'number' && typeof stored.accuracyMilliseconds === 'number'
    ? (stored as ClockSync)
    : null
}
