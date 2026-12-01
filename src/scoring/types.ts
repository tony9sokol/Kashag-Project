export type Grade = 'fail' | 'pass' | 'excellent' | 'missing'
export type ThresholdStatus = 'passed' | 'failed' | 'missingResults' | 'toReview'

export interface SoldierScore {
  runScore: number | null
  grade: Grade
  status: ThresholdStatus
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
  missingResults: 'אין זמן',
  toReview: 'לבדיקה',
}
