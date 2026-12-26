// pending: a combat soldier who ran but whose other exercises are not all in yet.
// pushUpsOnly: כ"מ 2, scored by push-ups alone. exempt: כ"מ 2+0, who does not run and is
// exempt from push-ups, so does no part of the test.
export type Grade =
  'excellent' | 'pass' | 'thresholdPass' | 'fail' | 'walking' | 'pushUpsOnly' | 'exempt' | 'missing' | 'pending'
export type ThresholdStatus = 'passed' | 'failed' | 'exempt' | 'missingResults' | 'toReview' | 'pending'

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
  exempt: 'פטור',
  missing: 'חסר',
  pending: 'ממתין לתרגילים',
}

export const STATUS_LABELS: Record<ThresholdStatus, string> = {
  passed: 'עבר',
  failed: 'נכשל',
  exempt: 'פטור מהמבחן',
  missingResults: 'אין זמן',
  toReview: 'לבדיקה',
  pending: 'ממתין לתרגילים',
}
