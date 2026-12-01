import type { EnteredStation, TestKind } from '../db/schema'

export type Station = 'run' | EnteredStation
export type Grade = 'fail' | 'pass' | 'excellent' | 'missing'
export type ThresholdStatus = 'passed' | 'failed' | 'missingResults' | 'toReview'

export type Results = Partial<Record<EnteredStation, number>>

export interface SoldierScore {
  grades: Partial<Record<Station, Grade>>
  status: ThresholdStatus
  excellentCount: number
  finalScore: number | null
}

export const ENTERED_STATIONS_BY_KIND: Record<TestKind, EnteredStation[]> = {
  alon: ['pushups'],
  tracks: ['sprint', 'pullups', 'st4', 'trapbar'],
}

export const STATION_LABELS: Record<Station, string> = {
  run: 'ריצת 3 ק"מ',
  pushups: 'שכיבות סמיכה',
  sprint: 'ספרינטים',
  pullups: 'מתח',
  st4: 'תחנה 4',
  trapbar: 'טראפבר',
}

export const GRADE_LABELS: Record<Grade, string> = {
  fail: 'נכשל',
  pass: 'עובר',
  excellent: 'מצטיין',
  missing: 'חסר',
}

export const STATUS_LABELS: Record<ThresholdStatus, string> = {
  passed: 'עבר',
  failed: 'נכשל',
  missingResults: 'חסרות תוצאות',
  toReview: 'לבדיקה',
}
