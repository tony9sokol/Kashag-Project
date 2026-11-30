import type { Countdown, Measurement } from './measurement'

export const MEASUREMENT_STORAGE_KEY = 'runTimer.measurement'

export function parseStoredMeasurement(storedValue: unknown): Measurement | null {
  if (!isObject(storedValue)) return null
  const { groupStartTimes, finishTimes, countdown, hasEnded } = storedValue
  if (!isRecordOfNumbers(groupStartTimes)) return null
  if (!isArrayOfNumbers(finishTimes)) return null
  if (countdown !== null && !isCountdown(countdown)) return null
  if (typeof hasEnded !== 'boolean') return null
  return { groupStartTimes, finishTimes, countdown, hasEnded }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isRecordOfNumbers(value: unknown): value is Record<string, number> {
  return isObject(value) && Object.values(value).every(isFiniteNumber)
}

function isArrayOfNumbers(value: unknown): value is number[] {
  return Array.isArray(value) && value.every(isFiniteNumber)
}

function isArrayOfStrings(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function isCountdown(value: unknown): value is Countdown {
  return isObject(value) && isFiniteNumber(value.startTime) && isArrayOfStrings(value.groupNames)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}
