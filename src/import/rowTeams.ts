import { companyLetterOf } from '../db/companyLetter'
import { parseBattalion } from '../db/soldierValidation'
import type { TeamKey } from '../db/teamIdentity'
import type { PreviewRow } from './validateRosterRows'

// The team a row of the list file belongs to.
export function teamKeyOfRow(row: PreviewRow): TeamKey {
  const battalion = parseBattalion(row.values.battalionText)
  return {
    name: row.values.teamName.trim(),
    // בנטל, פלוגה ב and ב' are all company ב.
    company: companyLetterOf(row.values.company) ?? row.values.company.trim(),
    battalion: battalion === 'unknown' ? null : battalion,
  }
}
