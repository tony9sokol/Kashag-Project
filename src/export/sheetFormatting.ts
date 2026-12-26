import type { Cell, Worksheet } from 'exceljs'
import type { Grade, ThresholdStatus } from '../scoring/types'

// No brackets: the phone's spreadsheet viewer shows [hh] or [mm] as written. Run and walk times
// stay under 24 hours, so plain hh:mm:ss shows them right.
export const DURATION_FORMAT = 'hh:mm:ss'
export const CLOCK_FORMAT = 'hh:mm:ss'
export const PERCENT_FORMAT = '0%'

const MINIMUM_COLUMN_WIDTH = 6
const MAXIMUM_COLUMN_WIDTH = 40
const COLUMN_PADDING = 4

const GRADE_FILL_COLORS: Record<Grade, string> = {
  excellent: 'FFFFD966',
  pass: 'FFC6EFCE',
  thresholdPass: 'FFFFEB9C',
  fail: 'FFFFC7CE',
  walking: 'FFBDD7EE',
  pushUpsOnly: 'FFBDD7EE',
  exempt: 'FFE0E0E0',
  missing: 'FFE0E0E0',
  pending: 'FFF2F2F2',
}

const STATUS_GRADES: Record<ThresholdStatus, Grade> = {
  passed: 'pass',
  failed: 'fail',
  exempt: 'exempt',
  missingResults: 'missing',
  toReview: 'missing',
  pending: 'pending',
}

export function applyTableLayout(sheet: Worksheet, frozenColumnCount: number, headerRow = 1): void {
  sheet.views = [{ rightToLeft: true, state: 'frozen', xSplit: frozenColumnCount, ySplit: headerRow }]
  sheet.autoFilter = { from: { row: headerRow, column: 1 }, to: { row: headerRow, column: sheet.columnCount } }
  styleHeadingRow(sheet, headerRow)
  applyPrintSetup(sheet)
  fitColumnWidths(sheet)
}

export function styleHeadingRow(sheet: Worksheet, rowNumber: number, color = 'FF1B4331'): void {
  const row = sheet.getRow(rowNumber)
  row.height = 25
  row.eachCell((cell) => styleHeadingCell(cell, color))
}

export function styleHeadingCell(cell: Cell, color = 'FF1B4331', size = 11): void {
  cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size }
  fillCell(cell, color)
}

export function applyHebrewLayout(sheet: Worksheet): void {
  sheet.views = sheet.views.map((view) => ({ ...view, rightToLeft: true, showGridLines: false }))
  sheet.properties.defaultRowHeight = 20
  sheet.eachRow((row) => {
    row.eachCell((cell) => {
      if (cell.isMerged && cell.master !== cell) return
      const hebrew = typeof cell.value === 'string' && /[\u0590-\u05ff]/u.test(cell.value)
      cell.alignment = {
        horizontal: hebrew ? 'right' : 'center',
        vertical: 'middle',
      }
      cell.font = { name: 'Arial', size: 11, ...cell.font }
    })
  })
}

export function applyPrintSetup(sheet: Worksheet): void {
  sheet.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
}

export function fillByGrade(cell: Cell, grade: Grade): void {
  fillCell(cell, GRADE_FILL_COLORS[grade])
}

export function fillCell(cell: Cell, argb: string): void {
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } }
}

export function fillByStatus(cell: Cell, status: ThresholdStatus): void {
  fillByGrade(cell, STATUS_GRADES[status])
}

export function fitColumnWidths(sheet: Worksheet): void {
  sheet.columns.forEach((column) => {
    let longestText = MINIMUM_COLUMN_WIDTH
    column.eachCell?.({ includeEmpty: false }, (cell) => {
      if (cell.isMerged) return
      const displayedLength = cell.numFmt ? 8 : cell.text.length
      longestText = Math.max(longestText, displayedLength + COLUMN_PADDING)
    })
    column.width = Math.min(longestText, MAXIMUM_COLUMN_WIDTH)
  })
}

export function toSheetName(name: string, usedNames: Set<string>): string {
  const baseName =
    name
      .replace(/[[\]:*?/\\]/g, ' ')
      .slice(0, 31)
      .replace(/^[\s']+|[\s']+$/g, '') || 'גיליון'
  let candidate = baseName
  for (let number = 2; usedNames.has(candidate.toLowerCase()); number++) {
    const suffix = ` ${number}`
    candidate = baseName.slice(0, 31 - suffix.length) + suffix
  }
  usedNames.add(candidate.toLowerCase())
  return candidate
}
