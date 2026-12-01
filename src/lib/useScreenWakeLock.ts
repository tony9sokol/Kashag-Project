import { useEffect } from 'react'

export function useScreenWakeLock(isActive: boolean): void {
  useEffect(() => {
    if (!isActive) return
    let wakeLock: WakeLockSentinel | null = null
    const acquireWakeLock = () => {
      void requestScreenWakeLock().then((sentinel) => {
        wakeLock = sentinel
      })
    }
    acquireWakeLock()
    document.addEventListener('visibilitychange', acquireWakeLock)
    return () => {
      document.removeEventListener('visibilitychange', acquireWakeLock)
      void wakeLock?.release().catch(() => undefined)
    }
  }, [isActive])
}

async function requestScreenWakeLock(): Promise<WakeLockSentinel | null> {
  if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return null
  try {
    return await navigator.wakeLock.request('screen')
  } catch {
    return null
  }
}
