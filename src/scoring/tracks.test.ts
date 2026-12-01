import { describe, expect, it } from 'vitest'
import { findTrackProfile, gradeStation, TRACK_PROFILES, type TrackProfile } from './tracks'
import type { Station } from './types'

function profileNamed(name: string): TrackProfile {
  const profile = findTrackProfile(name)
  if (!profile) throw new Error(`Missing profile ${name}`)
  return profile
}

describe('gradeStation lower is better', () => {
  const profile = profileNamed('חי"ר')

  it.each<[Station, number, string]>([
    ['run', 657, 'excellent'],
    ['run', 658, 'pass'],
    ['run', 810, 'pass'],
    ['run', 811, 'fail'],
    ['sprint', 43, 'excellent'],
    ['sprint', 44, 'pass'],
    ['sprint', 57, 'pass'],
    ['sprint', 58, 'fail'],
  ])('grades %s value %i as %s', (station, value, expected) => {
    expect(gradeStation(profile, station, value)).toBe(expected)
  })
})

describe('gradeStation higher is better', () => {
  const profile = profileNamed('קומנדו+מיוחדות+סיירות')

  it.each<[Station, number, string]>([
    ['pullups', 6, 'fail'],
    ['pullups', 7, 'pass'],
    ['pullups', 14, 'pass'],
    ['pullups', 15, 'excellent'],
    ['st4', 4, 'fail'],
    ['st4', 5, 'pass'],
    ['st4', 15, 'excellent'],
    ['trapbar', 4, 'fail'],
    ['trapbar', 5, 'pass'],
    ['trapbar', 9, 'pass'],
    ['trapbar', 10, 'excellent'],
  ])('grades %s value %i as %s', (station, value, expected) => {
    expect(gradeStation(profile, station, value)).toBe(expected)
  })
})

describe('track profiles', () => {
  it('grades a missing value as missing', () => {
    expect(gradeStation(TRACK_PROFILES[0], 'run', null)).toBe('missing')
  })

  it('keeps every profile threshold in the right order', () => {
    for (const profile of TRACK_PROFILES) {
      expect(profile.runSeconds.excellent).toBeLessThan(profile.runSeconds.pass)
      expect(profile.sprintSeconds.excellent).toBeLessThan(profile.sprintSeconds.pass)
      expect(profile.pullups.excellent).toBeGreaterThan(profile.pullups.pass)
      expect(profile.stationFour.excellent).toBeGreaterThan(profile.stationFour.pass)
      expect(profile.trapbar.excellent).toBeGreaterThan(profile.trapbar.pass)
    }
  })
})
