export const COUNTDOWN_SECONDS = 10

export interface Countdown {
  startTime: number
  groupNames: string[]
}

export interface Measurement {
  groupStartTimes: Record<string, number>
  finishTimes: number[]
  countdown: Countdown | null
  hasEnded: boolean
}

export function createEmptyMeasurement(): Measurement {
  return { groupStartTimes: {}, finishTimes: [], countdown: null, hasEnded: false }
}
