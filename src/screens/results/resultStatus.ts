import type { StatusTone } from '../../components/StatusTag'
import { finalOutcome, finalStatusLabel } from '../../export/resultsColumns'
import type { SoldierReport } from '../../scoring/soldierReports'

export type ResultFilter = 'all' | 'passed' | 'failed' | 'waiting' | 'missing'
type ResultGroup = Exclude<ResultFilter, 'all'> | 'exempt'

const TONES: Record<ResultGroup, StatusTone> = {
  passed: 'pass',
  failed: 'fail',
  waiting: 'wait',
  missing: 'none',
  exempt: 'none',
}

// The whole test, not only the run: a passed run still needs the push-ups, as in the Excel.
function findGroup(report: SoldierReport): ResultGroup {
  if (report.score.status === 'exempt') return 'exempt'
  return finalOutcome(report) ?? (report.score.status === 'missingResults' ? 'missing' : 'waiting')
}

export function describeResult(report: SoldierReport): { tone: StatusTone; label: string } {
  const group = findGroup(report)
  // Strength can come before the run: failed push-ups already decide, as on the Excel's failed list.
  const hasFailedBeforeRun = group === 'failed' && report.score.status === 'missingResults'
  return { tone: TONES[group], label: hasFailedBeforeRun ? 'לא עבר שכיבות' : finalStatusLabel(report) }
}

export function matchesFilter(report: SoldierReport, filter: ResultFilter): boolean {
  return filter === 'all' || findGroup(report) === filter
}
