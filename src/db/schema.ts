import type { RunRules } from '../scoring/rules/runRules'

export type TestKind = 'alon'
export type TestStatus = 'open' | 'closed'
export type Gender = 'M' | 'F'
export type LimitedFitnessLevel = 1 | 2

export const MAXIMUM_FINISHES = 400
export const MAXIMUM_WAVES = 10

export interface Test {
  id: string
  name: string
  kind: TestKind
  minRunSeconds: number
  rules?: RunRules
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
  isPraying: boolean
  limitedFitnessLevel: LimitedFitnessLevel | null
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
  waves: StartWave[]
  finishes: Finish[]
}
