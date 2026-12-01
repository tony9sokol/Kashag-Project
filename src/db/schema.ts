export type TestKind = 'alon' | 'tracks'
export type TestStatus = 'open' | 'closed'
export type Gender = 'M' | 'F'
export type EnteredStation = 'pushups' | 'sprint' | 'pullups' | 'st4' | 'trapbar'

export const MAXIMUM_FINISHES = 400
export const MAXIMUM_WAVES = 10
export const DEFAULT_MINIMUM_RUN_SECONDS = 8 * 60

export interface Test {
  id: string
  name: string
  kind: TestKind
  minRunSeconds: number
  status: TestStatus
  createdAt: number
  timerDeviceId: string | null
  timerEndedAt: number | null
}

export interface Team {
  id: string
  testId: string
  name: string
  company: string
}

export interface Soldier {
  id: string
  testId: string
  bib: number | null
  name: string
  teamId: string
  gender: Gender
  track: string | null
  mark: string | null
  updatedAt: number
}

export interface StationResult {
  id: string
  testId: string
  soldierId: string
  station: EnteredStation
  value: number
  updatedBy: string
  updatedAt: number
}

export interface StartWave {
  id: string
  testId: string
  waveNumber: number
  label: string
  teamIds: string[]
  markGroups: string[]
  startedAt: number
  cancelledAt: number | null
}

export interface Finish {
  id: string
  testId: string
  bib: number
  finishedAt: number
  deviceId: string
  deletedAt: number | null
}

export interface TestData {
  test: Test
  teams: Team[]
  soldiers: Soldier[]
  stationResults: StationResult[]
  waves: StartWave[]
  finishes: Finish[]
}
