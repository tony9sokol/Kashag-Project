const MILLISECONDS_PER_SECOND = 1000
const SECONDS_PER_MINUTE = 60
const SECONDS_PER_HOUR = 3600
const SECONDS_PER_DAY = 86400

export function toWholeSeconds(milliseconds: number): number {
  return Math.max(0, Math.floor(milliseconds / MILLISECONDS_PER_SECOND))
}

export function formatElapsedTime(elapsedMilliseconds: number): string {
  const totalSeconds = toWholeSeconds(elapsedMilliseconds)
  const hours = Math.floor(totalSeconds / SECONDS_PER_HOUR)
  const minutes = Math.floor((totalSeconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE)
  const seconds = totalSeconds % SECONDS_PER_MINUTE
  const minutesAndSeconds = `${padToTwoDigits(minutes)}:${padToTwoDigits(seconds)}`
  return hours > 0 ? `${hours}:${minutesAndSeconds}` : minutesAndSeconds
}

export function formatDayMonthYear(date: Date): string {
  const day = padToTwoDigits(date.getDate())
  const month = padToTwoDigits(date.getMonth() + 1)
  return `${day}.${month}.${date.getFullYear()}`
}

export function toFractionOfDay(milliseconds: number): number {
  return toWholeSeconds(milliseconds) / SECONDS_PER_DAY
}

export function toTimeOfDayFraction(timestamp: number): number {
  const date = new Date(timestamp)
  const secondsSinceMidnight =
    date.getHours() * SECONDS_PER_HOUR + date.getMinutes() * SECONDS_PER_MINUTE + date.getSeconds()
  return secondsSinceMidnight / SECONDS_PER_DAY
}

export function formatIsoDate(date: Date): string {
  return `${date.getFullYear()}-${padToTwoDigits(date.getMonth() + 1)}-${padToTwoDigits(date.getDate())}`
}

export function formatClockTime(timestamp: number): string {
  const date = new Date(timestamp)
  return `${padToTwoDigits(date.getHours())}:${padToTwoDigits(date.getMinutes())}:${padToTwoDigits(date.getSeconds())}`
}

export function formatSeconds(totalSeconds: number | null): string {
  return totalSeconds === null ? '' : formatElapsedTime(totalSeconds * MILLISECONDS_PER_SECOND)
}

export function parseMinutesAndSeconds(text: string): number | null {
  const match = /^(\d{1,3}):([0-5]\d)$/.exec(text.trim())
  return match ? Number(match[1]) * SECONDS_PER_MINUTE + Number(match[2]) : null
}

export function secondsToFractionOfDay(totalSeconds: number): number {
  return totalSeconds / SECONDS_PER_DAY
}

function padToTwoDigits(value: number): string {
  return String(value).padStart(2, '0')
}
