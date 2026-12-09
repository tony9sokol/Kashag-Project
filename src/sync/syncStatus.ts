import { useSyncExternalStore } from 'react'

// 'local': no team login, everything is on this phone. 'syncing': logged in to a team and
// still downloading it for the first time since the app opened. 'ready': the team's data
// on this phone matches the server's at least once.
export type SyncStatus = 'local' | 'syncing' | 'ready'

let status: SyncStatus = 'local'
const listeners = new Set<() => void>()

export function setSyncStatus(next: SyncStatus): void {
  if (status === next) return
  status = next
  listeners.forEach((listener) => listener())
}

export function getSyncStatus(): SyncStatus {
  return status
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore((listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, getSyncStatus)
}
