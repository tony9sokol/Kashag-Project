export type Grade = 'excellent' | 'pass' | 'thresholdPass' | 'fail' | 'walking' | 'missing'
export type ThresholdStatus = 'passed' | 'failed' | 'missingResults' | 'toReview'

export interface SoldierScore {
  runScore: number | null
  grade: Grade
  status: ThresholdStatus
}

export const GRADE_LABELS: Record<Grade, string> = {
  excellent: 'מצטיין',
  pass: 'עובר',
  thresholdPass: 'עובר סף',
  fail: 'לא עבר',
  walking: 'הליכה',
  missing: 'חסר',
}

export const STATUS_LABELS: Record<ThresholdStatus, string> = {
  passed: 'עבר',
  failed: 'נכשל',
  missingResults: 'אין זמן',
  toReview: 'לבדיקה',
}
