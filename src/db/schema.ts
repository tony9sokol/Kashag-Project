import type { RunRules } from '../scoring/rules/runRules'

export type TestKind = 'alon'
export type TestStatus = 'open' | 'closed'
export type Gender = 'M' | 'F'
// כ"מ 0 only runs, 1 walks and does push-ups, 2 only does push-ups, 3 is not tested.
export type LimitedFitnessLevel = 0 | 1 | 2 | 3

export const MAXIMUM_FINISHES = 400
export const MAXIMUM_WAVES = 10

export interface Test {
  id: string
  name: string
  kind: TestKind
  rules?: RunRules
  status: TestStatus
  createdAt: number
  timerDeviceId: string | null
  timerEndedAt: number | null
  // While this time is in the future the results are shown to the cadets (see src/publish).
  publishedUntil?: number | null
  // Opening tests measure combat soldiers against the start threshold; middle and final
  // tests (the default) against the end.
  stage?: TestStage
}

export interface Team {
  id: string
  testId: string
  name: string
  company: string
  // Teams of different battalions can share a company and number.
  battalion?: Battalion | null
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
  // Optional details entered by hand; soldiers from a file or saved before have none.
  battalion?: Battalion | null
  // The combat test level (רמת מבחן) instead of a role, so lists do not show roles. Soldiers
  // entered before it have roleType instead, which is still read.
  testLevel?: TestLevel | null
  roleType?: RoleType | null
  // Free text such as a פקטור, entered by hand.
  notes?: string | null
  // Set for a soldier added on a finish number without a team: the wave they ran with.
  startWaveId?: string | null
  // Push-ups, usually counted on another day: how many, or exempt from the strength part.
  pushUps?: number | null
  isPushUpsExempt?: boolean
  // Combat soldiers' other exercises: the 2×150 m sprint time, pull-ups, parallel bars or
  // bench press (by level), and trap bar lifts.
  sprintSeconds?: number | null
  pullUps?: number | null
  pressReps?: number | null
  trapBarReps?: number | null
  updatedAt: number
}

// Which threshold a test measures against: opening tests the start of the course, middle
// and final tests the end.
export const TEST_STAGES = ['start', 'end'] as const
export type TestStage = (typeof TEST_STAGES)[number]

export const BATTALIONS = ['הדס', 'דקל', 'רימון', 'אלון', 'ארז', 'גפן'] as const
export type Battalion = (typeof BATTALIONS)[number]

// Battalions with no combat soldiers: everyone there is staff (מטה), whatever role a list gives.
export const STAFF_BATTALIONS: readonly Battalion[] = ['אלון', 'ארז']

export const ROLE_TYPES = ['חי"ר', 'מיוחדות', 'שריון+הנדסה', 'יהלום/עוקץ'] as const
export type RoleType = (typeof ROLE_TYPES)[number]

// Men: 1 מיוחדות, 2 חי"ר, 3 שריון+הנדסה. Women: 1 יהלום/עוקץ, 2 any other combat role.
export const TEST_LEVELS = [1, 2, 3] as const
export type TestLevel = (typeof TEST_LEVELS)[number]

export interface StartWave {
  id: string
  testId: string
  waveNumber: number
  label: string
  teamIds: string[]
  markGroups: string[]
  // Companies started by name, whether or not their soldiers are listed yet.
  companies?: string[]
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
