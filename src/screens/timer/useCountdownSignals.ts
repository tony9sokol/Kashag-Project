import { useEffect } from 'react'
import { playTone, vibrate } from '../../lib/deviceFeedback'
import { sharedNow } from '../../lib/sharedClock'

const MILLISECONDS_PER_SECOND = 1000
const FINAL_SECONDS_THRESHOLD = 3
const SECOND_SIGNAL = { frequencyHertz: 660, durationSeconds: 0.12, vibrationMilliseconds: 25 }
const FINAL_SECOND_SIGNAL = { frequencyHertz: 880, durationSeconds: 0.12, vibrationMilliseconds: 60 }
const START_SIGNAL = { frequencyHertz: 1320, durationSeconds: 0.6, vibrationMilliseconds: 400 }

type Signal = typeof SECOND_SIGNAL

export function useCountdownSignals(startTime: number | null): void {
  useEffect(() => {
    if (startTime === null) return
    const timeoutIds = scheduleSignals(startTime, sharedNow())
    return () => timeoutIds.forEach((timeoutId) => window.clearTimeout(timeoutId))
  }, [startTime])
}

function scheduleSignals(startTime: number, currentTime: number): number[] {
  const millisecondsLeft = startTime - currentTime
  const secondsLeft = Math.ceil(millisecondsLeft / MILLISECONDS_PER_SECOND)
  const secondTimeouts = Array.from({ length: Math.max(0, secondsLeft) }, (_unused, index) => {
    const second = secondsLeft - index
    const delay = millisecondsLeft - second * MILLISECONDS_PER_SECOND
    return window.setTimeout(() => emit(chooseSecondSignal(second)), Math.max(0, delay))
  })
  return [...secondTimeouts, window.setTimeout(() => emit(START_SIGNAL), Math.max(0, millisecondsLeft))]
}

function chooseSecondSignal(second: number): Signal {
  return second <= FINAL_SECONDS_THRESHOLD ? FINAL_SECOND_SIGNAL : SECOND_SIGNAL
}

function emit(signal: Signal): void {
  playTone(signal.frequencyHertz, signal.durationSeconds)
  vibrate(signal.vibrationMilliseconds)
}
