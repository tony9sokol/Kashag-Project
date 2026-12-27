import type { StatusTone } from '../../components/StatusTag'
import type { SoldierReport } from '../../scoring/soldierReports'
import { GRADE_LABELS, type ThresholdStatus } from '../../scoring/types'

const TONES: Record<ThresholdStatus, StatusTone> = {
  passed: 'pass',
  failed: 'fail',
  exempt: 'none',
  missingResults: 'none',
  toReview: 'wait',
  pending: 'wait',
}

// One label per soldier, joining the grade and the threshold status the scoring gave.
export function describeResult({ score }: SoldierReport): { tone: StatusTone; label: string } {
  return { tone: TONES[score.status], label: findLabel(score) }
}

function findLabel({ grade, status }: SoldierReport['score']): string {
  if (status === 'toReview') return 'לבדיקה'
  if (status === 'pending') return 'ממתין'
  if (status === 'missingResults') return 'אין זמן'
  if (grade === 'walking') return status === 'passed' ? 'עבר בהליכה' : 'לא עבר'
  if (grade === 'pushUpsOnly') return status === 'passed' ? 'עבר' : 'לא עבר'
  return GRADE_LABELS[grade]
}

export type ResultFilter = 'all' | 'passed' | 'failed' | 'waiting' | 'missing'

export function matchesFilter(report: SoldierReport, filter: ResultFilter): boolean {
  const { status } = report.score
  if (filter === 'all') return true
  if (filter === 'waiting') return status === 'pending' || status === 'toReview'
  if (filter === 'missing') return status === 'missingResults'
  return status === filter
}
