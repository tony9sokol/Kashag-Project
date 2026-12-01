import { gradeHigherIsBetter, gradeLowerIsBetter, type Threshold } from './thresholds'
import type { Grade, Station } from './types'

export interface TrackProfile {
  name: string
  runSeconds: Threshold
  sprintSeconds: Threshold
  pullups: Threshold & { weightLabel: string }
  stationFour: Threshold & { name: string }
  trapbar: Threshold
}

function minutesAndSeconds(minutes: number, seconds: number): number {
  return minutes * 60 + seconds
}

export const TRACK_PROFILES: TrackProfile[] = [
  {
    name: 'שריון+הנדסה',
    runSeconds: { pass: minutesAndSeconds(14, 15), excellent: minutesAndSeconds(10, 57) },
    sprintSeconds: { pass: 59, excellent: 43 },
    pullups: { weightLabel: '7 ק"ג', pass: 6, excellent: 15 },
    stationFour: { name: 'מקבילים', pass: 9, excellent: 20 },
    trapbar: { pass: 5, excellent: 10 },
  },
  {
    name: 'חי"ר',
    runSeconds: { pass: minutesAndSeconds(13, 30), excellent: minutesAndSeconds(10, 57) },
    sprintSeconds: { pass: 57, excellent: 43 },
    pullups: { weightLabel: '7 ק"ג', pass: 8, excellent: 15 },
    stationFour: { name: 'מקבילים', pass: 13, excellent: 20 },
    trapbar: { pass: 5, excellent: 10 },
  },
  {
    name: 'קומנדו+מיוחדות+סיירות',
    runSeconds: { pass: minutesAndSeconds(12, 50), excellent: minutesAndSeconds(10, 57) },
    sprintSeconds: { pass: 55, excellent: 43 },
    pullups: { weightLabel: '15 ק"ג', pass: 7, excellent: 15 },
    stationFour: { name: 'לחיצות חזה 60 ק"ג', pass: 5, excellent: 15 },
    trapbar: { pass: 5, excellent: 10 },
  },
]

export function findTrackProfile(trackName: string | null): TrackProfile | null {
  return TRACK_PROFILES.find((profile) => profile.name === trackName) ?? null
}

export function gradeStation(profile: TrackProfile, station: Station, value: number | null): Grade {
  switch (station) {
    case 'run':
      return gradeLowerIsBetter(profile.runSeconds, value)
    case 'sprint':
      return gradeLowerIsBetter(profile.sprintSeconds, value)
    case 'pullups':
      return gradeHigherIsBetter(profile.pullups, value)
    case 'st4':
      return gradeHigherIsBetter(profile.stationFour, value)
    case 'trapbar':
      return gradeHigherIsBetter(profile.trapbar, value)
    case 'pushups':
      return 'missing'
  }
}
