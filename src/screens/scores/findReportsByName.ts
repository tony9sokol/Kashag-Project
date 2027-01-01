import { normalizeNameForLookup } from '../../publish/nameLock'
import type { SoldierReport } from '../../scoring/soldierReports'

const MINIMUM_QUERY_LENGTH = 2

// Every typed word has to appear in the name, in any order and without quote marks.
export function findReportsByName(reports: SoldierReport[], query: string): SoldierReport[] {
  if (query.trim().length < MINIMUM_QUERY_LENGTH) return []
  const words = normalizeNameForLookup(query).split(' ').filter(Boolean)
  if (words.length === 0) return []
  return reports.filter((report) => {
    const name = normalizeNameForLookup(report.soldier.name)
    return words.every((word) => name.includes(word))
  })
}
