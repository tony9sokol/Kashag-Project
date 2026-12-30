import { companyOfList } from '../db/companyLetter'
import { parseBattalion } from '../db/soldierValidation'
import type { TeamKey } from '../db/teamIdentity'
import type { PreviewRow } from './validateRosterRows'

// The team a row of the list file belongs to.
export function teamKeyOfRow(row: PreviewRow): TeamKey {
  const battalion = parseBattalion(row.values.battalionText)
  return {
    name: row.values.teamName.trim(),
    company: companyOfList(row.values.company),
    battalion: battalion === 'unknown' ? null : battalion,
  }
}
