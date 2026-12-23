// pending: a combat soldier who ran but whose other exercises are not all in yet.
// pushUpsOnly: כ"מ 2, scored by push-ups alone.
export type Grade = 'excellent' | 'pass' | 'thresholdPass' | 'fail' | 'walking' | 'pushUpsOnly' | 'missing' | 'pending'
export type ThresholdStatus = 'passed' | 'failed' | 'missingResults' | 'toReview' | 'pending'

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
  pushUpsOnly: 'שכיבות בלבד',
  missing: 'חסר',
  pending: 'ממתין לתרגילים',
}

export const STATUS_LABELS: Record<ThresholdStatus, string> = {
  passed: 'עבר',
  failed: 'נכשל',
  missingResults: 'אין זמן',
  toReview: 'לבדיקה',
  pending: 'ממתין לתרגילים',
}
