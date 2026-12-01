import type { Cell, Worksheet } from 'exceljs'
import type { Grade, ThresholdStatus } from '../scoring/types'

export const DURATION_FORMAT = '[mm]:ss'
export const CLOCK_FORMAT = 'hh:mm:ss'
export const PERCENT_FORMAT = '0%'

const MINIMUM_COLUMN_WIDTH = 6
const MAXIMUM_COLUMN_WIDTH = 40
const COLUMN_PADDING = 2

const GRADE_FILL_COLORS: Record<Grade, string> = {
  excellent: 'FF63BE7B',
  pass: 'FFC6EFCE',
  thresholdPass: 'FFFFEB9C',
  fail: 'FFFFC7CE',
  walking: 'FFBDD7EE',
  missing: 'FFE0E0E0',
}

const STATUS_GRADES: Record<ThresholdStatus, Grade> = {
  passed: 'pass',
  failed: 'fail',
  missingResults: 'missing',
  toReview: 'missing',
}

export function applyTableLayout(sheet: Worksheet, frozenColumnCount: number): void {
  sheet.views = [{ rightToLeft: true, state: 'frozen', xSplit: frozenColumnCount, ySplit: 1 }]
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columnCount } }
  sheet.getRow(1).font = { bold: true }
  applyPrintSetup(sheet)
  fitColumnWidths(sheet)
}

export function applyPrintSetup(sheet: Worksheet): void {
  sheet.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
}

export function fillByGrade(cell: Cell, grade: Grade): void {
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GRADE_FILL_COLORS[grade] } }
}

export function fillByStatus(cell: Cell, status: ThresholdStatus): void {
  fillByGrade(cell, STATUS_GRADES[status])
}

export function fitColumnWidths(sheet: Worksheet): void {
  sheet.columns.forEach((column) => {
    let longestText = MINIMUM_COLUMN_WIDTH
    column.eachCell?.({ includeEmpty: false }, (cell) => {
      longestText = Math.max(longestText, cell.text.length + COLUMN_PADDING)
    })
    column.width = Math.min(longestText, MAXIMUM_COLUMN_WIDTH)
  })
}

export function toSheetName(name: string, usedNames: Set<string>): string {
  const baseName =
    name
      .replace(/[[\]:*?/\\]/g, ' ')
      .slice(0, 28)
      .trim() || 'גיליון'
  let candidate = baseName
  for (let suffix = 2; usedNames.has(candidate); suffix++) candidate = `${baseName} ${suffix}`
  usedNames.add(candidate)
  return candidate
}
