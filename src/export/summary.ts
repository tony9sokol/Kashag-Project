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

export interface GroupPassRate {
  name: string
  registered: number
  passed: number
  passRate: number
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

export function calculatePassRates(
  reports: SoldierReport[],
  groupNameOf: (report: SoldierReport) => string,
): GroupPassRate[] {
  const groupNames = [...new Set(reports.map(groupNameOf))].sort((first, second) => first.localeCompare(second, 'he'))
  return groupNames.map((name) =>
    buildPassRate(
      name,
      reports.filter((report) => groupNameOf(report) === name),
    ),
  )
}

function buildPassRate(name: string, groupReports: SoldierReport[]): GroupPassRate {
  const passed = groupReports.filter((report) => report.score.status === 'passed').length
  return {
    name,
    registered: groupReports.length,
    passed,
    passRate: groupReports.length === 0 ? 0 : passed / groupReports.length,
  }
}
