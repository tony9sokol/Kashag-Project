import { useEffect, useState } from 'react'

const COUNTDOWN_REFRESH_MILLISECONDS = 100
const CLOCK_REFRESH_MILLISECONDS = 1000

export function useTimerClock(latestStartTime: number | null): number {
  const [currentTime, setCurrentTime] = useState(() => Date.now())
  const isCountingDown = latestStartTime !== null && latestStartTime > currentTime

  useEffect(() => {
    const refreshMilliseconds = isCountingDown ? COUNTDOWN_REFRESH_MILLISECONDS : CLOCK_REFRESH_MILLISECONDS
    const intervalId = window.setInterval(() => setCurrentTime(Date.now()), refreshMilliseconds)
    return () => window.clearInterval(intervalId)
  }, [isCountingDown])

  return currentTime
}
