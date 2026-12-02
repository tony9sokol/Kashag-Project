import { secondsToFractionOfDay } from '../lib/timeFormatting'
import type { SoldierReport } from '../scoring/soldierReports'
import type { ThresholdStatus } from '../scoring/types'

export interface StatusCounts {
  registered: number
  finished: number
  passed: number
  failed: number
  missingResults: number
  toReview: number
}

export function countStatuses(reports: SoldierReport[]): StatusCounts {
  const countStatus = (status: ThresholdStatus) => reports.filter((report) => report.score.status === status).length
  return {
    registered: reports.length,
    finished: reports.filter((report) => report.runSeconds !== null).length,
    passed: countStatus('passed'),
    failed: countStatus('failed'),
    missingResults: countStatus('missingResults'),
    toReview: countStatus('toReview'),
  }
}

export const GROUP_SUMMARY_HEADERS = [
  'מצבה',
  'נבחנו',
  'לא נבחנו',
  'רצו',
  'זמן ממוצע',
  'הכי מהיר',
  'מצטיין',
  'עובר',
  'עובר סף',
  'לא עבר',
  'אחוז עוברים',
  'ציון ממוצע',
]

export function summarizeGroup(reports: SoldierReport[]): Array<number | null> {
  const grades = (['excellent', 'pass', 'thresholdPass', 'fail'] as const).map(
    (grade) => reports.filter(({ score }) => score.grade === grade).length,
  )
  const passed = grades[0] + grades[1] + grades[2]
  const ran = passed + grades[3]
  const times = reports.filter(({ score }) => score.runScore !== null).map(({ runSeconds }) => runSeconds!)
  return [
    null,
    reports.filter(({ soldier }) => soldier.bib !== null).length,
    null,
    ran,
    times.length ? secondsToFractionOfDay(times.reduce((sum, time) => sum + time, 0) / times.length) : null,
    times.length ? secondsToFractionOfDay(Math.min(...times)) : null,
    ...grades,
    ran ? passed / ran : null,
    null,
  ]
}
