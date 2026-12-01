import type { Soldier, Team } from '../db/schema'
import { isKnownMark, isValidBibText, parseBibText, parseGender } from '../db/soldierValidation'
import { normalizeSoldierName } from '../db/soldiersRepository'
import { ROSTER_COLUMNS, type RosterField } from './rosterColumns'

export type RosterRowValues = Record<RosterField, string>

export interface PreviewRow {
  rowNumber: number
  values: RosterRowValues
  errors: string[]
}

export type RosterPreview = { isReadable: true; rows: PreviewRow[] } | { isReadable: false; missingHeaders: string[] }

interface ExistingRoster {
  teams: Team[]
  soldiers: Soldier[]
}

export function buildRosterPreview(cells: string[][], existing: ExistingRoster): RosterPreview {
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
  return { isReadable: true, rows: rows.map((row) => ({ ...row, errors: validateRow(row, rows, existing) })) }
}

function mapColumnIndexes(headerRow: string[]): Record<RosterField, number> {
  const trimmedHeaders = headerRow.map((header) => header.trim())
  return Object.fromEntries(
    ROSTER_COLUMNS.map((column) => [column.field, trimmedHeaders.indexOf(column.header)]),
  ) as Record<RosterField, number>
}

function readRowValues(row: string[], columnIndexes: Record<RosterField, number>): RosterRowValues {
  const valueAt = (index: number) => (index === -1 ? '' : (row[index] ?? '').trim())
  return Object.fromEntries(
    ROSTER_COLUMNS.map((column) => [column.field, valueAt(columnIndexes[column.field])]),
  ) as RosterRowValues
}

function validateRow(row: PreviewRow, allRows: PreviewRow[], existing: ExistingRoster): string[] {
  const { values } = row
  const errors = validateFields(values, existing.teams)
  if (isBibRepeatedInFile(row, allRows)) errors.push('המספר מופיע פעמיים בקובץ')
  if (isBibAlreadyRegistered(values, existing.soldiers)) errors.push('המספר כבר רשום')
  if (isCadetAlreadyRegistered(values, existing)) errors.push('החייל כבר רשום בצוות')
  return errors
}

function validateFields(values: RosterRowValues, teams: Team[]): string[] {
  const errors: string[] = []
  if (normalizeSoldierName(values.name).length < 2) errors.push('חסר שם מלא')
  if (!isValidBibText(values.bibText)) errors.push('מספר לא תקין')
  if (parseGender(values.genderText) === null) errors.push('מין לא מוכר (ב/נ)')
  if (!isKnownMark(values.mark)) errors.push('סימון לא מוכר')
  if (!values.teamName) errors.push('חסר צוות')
  else if (!findTeam(teams, values.teamName) && !values.company) errors.push('צוות חדש צריך פלוגה')
  return errors
}

function isBibRepeatedInFile(row: PreviewRow, allRows: PreviewRow[]): boolean {
  const bib = row.values.bibText
  return bib !== '' && allRows.some((other) => other.rowNumber !== row.rowNumber && other.values.bibText === bib)
}

function isBibAlreadyRegistered(values: RosterRowValues, soldiers: Soldier[]): boolean {
  if (!isValidBibText(values.bibText)) return false
  const bib = parseBibText(values.bibText)
  return bib !== null && soldiers.some((soldier) => soldier.bib === bib)
}

function isCadetAlreadyRegistered(values: RosterRowValues, existing: ExistingRoster): boolean {
  const team = findTeam(existing.teams, values.teamName)
  const name = normalizeSoldierName(values.name)
  return team !== undefined && existing.soldiers.some((soldier) => soldier.teamId === team.id && soldier.name === name)
}

export function findTeam(teams: Team[], teamName: string): Team | undefined {
  return teams.find((team) => team.name === teamName.trim())
}
