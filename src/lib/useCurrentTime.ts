import { useEffect, useState } from 'react'

export function useCurrentTime(refreshIntervalMilliseconds: number): number {
  const [currentTime, setCurrentTime] = useState(() => Date.now())

  useEffect(() => {
    const intervalId = window.setInterval(() => setCurrentTime(Date.now()), refreshIntervalMilliseconds)
    return () => window.clearInterval(intervalId)
  }, [refreshIntervalMilliseconds])

  return currentTime
}
