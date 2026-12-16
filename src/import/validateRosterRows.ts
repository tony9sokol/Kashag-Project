import type { Team } from '../db/schema'
import {
  isKnownLimitedFitnessText,
  isKnownPrayingText,
  parseBattalion,
  parseGender,
  parseRoleType,
} from '../db/soldierValidation'
import { normalizeSoldierName } from '../db/soldiersRepository'
import { ROSTER_COLUMNS, type RosterField } from './rosterColumns'

export type RosterRowValues = Record<RosterField, string>

export interface PreviewRow {
  rowNumber: number
  values: RosterRowValues
  errors: string[]
}

export type RosterPreview = { isReadable: true; rows: PreviewRow[] } | { isReadable: false; missingHeaders: string[] }

export function buildRosterPreview(cells: string[][]): RosterPreview {
  const [headerRow = [], ...dataRows] = cells
  const columnIndexes = mapColumnIndexes(headerRow)
  const missingHeaders = ROSTER_COLUMNS.filter((column) => column.isRequired && columnIndexes[column.field] === -1)
  if (missingHeaders.length > 0)
    return { isReadable: false, missingHeaders: missingHeaders.map((column) => column.header) }
  const rows = dataRows.map((row, index) => ({
    rowNumber: index + 2,
    values: readRowValues(row, columnIndexes),
    errors: [],
  }))
  return { isReadable: true, rows: rows.map((row) => ({ ...row, errors: validateRow(row, rows) })) }
}

function mapColumnIndexes(headerRow: string[]): Record<RosterField, number> {
  const headers = headerRow.map(normalizeHeader)
  return Object.fromEntries(
    ROSTER_COLUMNS.map((column) => {
      const acceptedHeaders = [column.header, ...column.alternativeHeaders].map(normalizeHeader)
      return [column.field, headers.findIndex((header) => acceptedHeaders.includes(header))]
    }),
  ) as Record<RosterField, number>
}

function normalizeHeader(header: string): string {
  return header.trim().replace(/״/g, '"')
}

function readRowValues(row: string[], columnIndexes: Record<RosterField, number>): RosterRowValues {
  const valueAt = (index: number) => (index === -1 ? '' : (row[index] ?? '').trim())
  return Object.fromEntries(
    ROSTER_COLUMNS.map((column) => [column.field, valueAt(columnIndexes[column.field])]),
  ) as RosterRowValues
}

function validateRow(row: PreviewRow, allRows: PreviewRow[]): string[] {
  const errors = validateFields(row.values)
  if (isCadetRepeatedInFile(row, allRows)) errors.push('החייל מופיע פעמיים בקובץ')
  const conflictingRow = findCompanyConflict(row, allRows)
  if (conflictingRow) errors.push(`הצוות מופיע עם פלוגה אחרת בשורה ${conflictingRow.rowNumber}`)
  return errors
}

function validateFields(values: RosterRowValues): string[] {
  const errors: string[] = []
  if (normalizeSoldierName(values.name).length < 2) errors.push('חסר שם מלא')
  if (parseGender(values.genderText) === null) errors.push('מין לא מוכר (בן או בת)')
  if (!isKnownPrayingText(values.prayingText)) errors.push('מתפלל: כן או ריק')
  if (!isKnownLimitedFitnessText(values.limitedFitnessText)) errors.push('כ"מ: 1, 2 או ריק')
  if (parseRoleType(values.roleText) === 'unknown')
    errors.push('סוג תפקיד: חי"ר, מיוחדות, שריון+הנדסה, יהלום/עוקץ או ריק')
  if (parseBattalion(values.battalionText) === 'unknown') errors.push('גדוד לא מוכר')
  if (!values.teamName) errors.push('חסר צוות')
  if (!values.company) errors.push('חסרה פלוגה')
  return errors
}

function isCadetRepeatedInFile(row: PreviewRow, allRows: PreviewRow[]): boolean {
  const name = normalizeSoldierName(row.values.name)
  const teamName = row.values.teamName.trim()
  return allRows.some(
    (other) =>
      other.rowNumber < row.rowNumber &&
      normalizeSoldierName(other.values.name) === name &&
      other.values.teamName.trim() === teamName,
  )
}

function findCompanyConflict(row: PreviewRow, allRows: PreviewRow[]): PreviewRow | undefined {
  const { teamName, company } = row.values
  if (!teamName || !company) return undefined
  return allRows.find(
    (other) =>
      other.rowNumber < row.rowNumber &&
      other.values.teamName === teamName &&
      other.values.company !== '' &&
      other.values.company !== company,
  )
}

export function findTeam(teams: Team[], teamName: string): Team | undefined {
  return teams.find((team) => team.name === teamName.trim())
}
