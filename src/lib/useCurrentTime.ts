import { useEffect, useState } from 'react'
import { sharedNow } from './sharedClock'

export function useCurrentTime(refreshIntervalMilliseconds: number): number {
  const [currentTime, setCurrentTime] = useState(() => sharedNow())

  useEffect(() => {
    const intervalId = window.setInterval(() => setCurrentTime(sharedNow()), refreshIntervalMilliseconds)
    return () => window.clearInterval(intervalId)
  }, [refreshIntervalMilliseconds])

  return currentTime
}
