import { useEffect } from 'react'
import { playTone, vibrate } from '../../shared/deviceFeedback'
import { useCurrentTime } from '../../shared/useCurrentTime'
import type { Countdown } from './measurement'

const COUNTDOWN_REFRESH_MILLISECONDS = 100
const MILLISECONDS_PER_SECOND = 1000
const FINAL_SECONDS_THRESHOLD = 3
const SECOND_TONE = { frequencyHertz: 660, durationSeconds: 0.12, vibrationMilliseconds: 25 }
const FINAL_SECOND_TONE = { frequencyHertz: 880, durationSeconds: 0.12, vibrationMilliseconds: 60 }
const START_TONE = { frequencyHertz: 1320, durationSeconds: 0.6, vibrationMilliseconds: 400 }

export function useCountdown(countdown: Countdown, onComplete: () => void): number {
  const currentTime = useCurrentTime(COUNTDOWN_REFRESH_MILLISECONDS)
  const secondsLeft = Math.ceil((countdown.startTime - currentTime) / MILLISECONDS_PER_SECOND)

  useEffect(() => {
    if (secondsLeft > 0) {
      signalSecond(secondsLeft)
      return
    }
    signal(START_TONE)
    onComplete()
  }, [secondsLeft, onComplete])

  return Math.max(1, secondsLeft)
}

function signalSecond(secondsLeft: number): void {
  signal(secondsLeft <= FINAL_SECONDS_THRESHOLD ? FINAL_SECOND_TONE : SECOND_TONE)
}

function signal(tone: typeof SECOND_TONE): void {
  playTone(tone.frequencyHertz, tone.durationSeconds)
  vibrate(tone.vibrationMilliseconds)
}
