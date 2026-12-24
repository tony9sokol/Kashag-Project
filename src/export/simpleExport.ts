import type { Workbook, Worksheet } from 'exceljs'
import type { TestData } from '../db/schema'
import { getFirstStartTime } from '../db/timerSelectors'
import { testLevelOf } from '../db/soldierValidation'
import { shareOrDownload } from '../lib/shareOrDownload'
import { formatDayMonthYear, secondsToFractionOfDay } from '../lib/timeFormatting'
import { buildSoldierReports, type SoldierReport } from '../scoring/soldierReports'
import { buildExportFileName } from './exportResults'
import { DURATION_FORMAT, fillCell, styleHeadingRow } from './sheetFormatting'

const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
type TimedReport = SoldierReport & { runSeconds: number }

interface SimpleColumn {
  header: string
  width: number
  valueOf: (report: TimedReport) => string | number
  isTime?: boolean
  // Text columns read from the right; short values are centered.
  isText?: boolean
}

const NAME_COLUMN: SimpleColumn = {
  header: 'שם מלא',
  width: 26,
  valueOf: (report) => report.soldier.name,
  isText: true,
}
const TEAM_COLUMN: SimpleColumn = { header: 'צוות', width: 9, valueOf: (report) => report.teamName }
const COMPANY_COLUMN: SimpleColumn = { header: 'פלוגה', width: 9, valueOf: (report) => report.company }
const BATTALION_COLUMN: SimpleColumn = {
  header: 'גדוד',
  width: 10,
  valueOf: (report) => report.soldier.battalion ?? '',
}
const LEVEL_COLUMN: SimpleColumn = {
  header: 'רמת מבחן',
  width: 10,
  valueOf: (report) => testLevelOf(report.soldier) ?? '',
}
const NOTES_COLUMN: SimpleColumn = {
  header: 'הערות',
  width: 32,
  valueOf: (report) => report.soldier.notes ?? '',
  isText: true,
}
const TIME_COLUMN: SimpleColumn = {
  header: 'זמן',
  width: 11,
  valueOf: (report) => secondsToFractionOfDay(report.runSeconds),
  isTime: true,
}
const HEADER_ROW = 4
const STRIPE_COLOR = 'FFF2F2F7'
const LINE_COLOR = 'FFE5E5EA'

// A one-sheet file to read or forward: everyone who has a time, fastest first.
export async function exportSimpleResults(testData: TestData): Promise<void> {
  const testDate = new Date(getFirstStartTime(testData.waves) ?? testData.test.createdAt)
  const file = await buildSimpleResultsFile(testData, testDate)
  await shareOrDownload(file, buildExportFileName(`${testData.test.name} זמנים`, testDate))
}

export async function buildSimpleResultsFile(testData: TestData, testDate: Date): Promise<Blob> {
  const { default: ExcelJS } = await import('exceljs')
  const workbook = new ExcelJS.Workbook()
  fillSimpleWorkbook(workbook, testData, testDate)
  const content = await workbook.xlsx.writeBuffer()
  return new Blob([content], { type: XLSX_MIME_TYPE })
}

export function listTimedReports(testData: TestData): TimedReport[] {
  return buildSoldierReports(testData)
    .filter((report): report is TimedReport => report.runSeconds !== null)
    .sort(
      (first, second) =>
        first.runSeconds - second.runSeconds || first.soldier.name.localeCompare(second.soldier.name, 'he'),
    )
}

export function fillSimpleWorkbook(workbook: Workbook, testData: TestData, testDate: Date): void {
  const sheet = workbook.addWorksheet('זמנים', {
    views: [{ rightToLeft: true, showGridLines: false, state: 'frozen', ySplit: HEADER_ROW }],
    pageSetup: { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  })
  const reports = listTimedReports(testData)
  const columns = chooseColumns(reports)
  addTitle(
    sheet,
    testData.test.name,
    `תאריך ${formatDayMonthYear(testDate)} · ${reports.length} עם זמן`,
    columns.length,
  )
  sheet.getRow(HEADER_ROW).values = columns.map((column) => column.header)
  styleHeadingRow(sheet, HEADER_ROW)
  reports.forEach((report, index) => addReportRow(sheet, columns, report, HEADER_ROW + 1 + index))
  columns.forEach((column, index) => (sheet.getColumn(index + 1).width = column.width))
  sheet.getRow(HEADER_ROW).eachCell((cell, column) => {
    cell.alignment = { horizontal: columns[column - 1]?.isText ? 'right' : 'center', vertical: 'middle' }
  })
  if (reports.length > 0)
    sheet.autoFilter = { from: { row: HEADER_ROW, column: 1 }, to: { row: HEADER_ROW, column: columns.length } }
}

// Battalion, test level and notes are optional, so their columns appear only when someone has them.
function chooseColumns(reports: TimedReport[]): SimpleColumn[] {
  const hasBattalion = reports.some((report) => report.soldier.battalion)
  const hasLevel = reports.some((report) => testLevelOf(report.soldier))
  const hasNotes = reports.some((report) => report.soldier.notes)
  return [
    NAME_COLUMN,
    TEAM_COLUMN,
    COMPANY_COLUMN,
    ...(hasBattalion ? [BATTALION_COLUMN] : []),
    ...(hasLevel ? [LEVEL_COLUMN] : []),
    TIME_COLUMN,
    // Notes last: they can be long, and the time stays next to the name's details.
    ...(hasNotes ? [NOTES_COLUMN] : []),
  ]
}

function addTitle(sheet: Worksheet, title: string, subtitle: string, columnCount: number): void {
  sheet.mergeCells(1, 1, 1, columnCount)
  sheet.mergeCells(2, 1, 2, columnCount)
  const titleCell = sheet.getCell(1, 1)
  titleCell.value = title
  titleCell.font = { name: 'Arial', bold: true, size: 16 }
  titleCell.alignment = { horizontal: 'right', vertical: 'middle' }
  sheet.getRow(1).height = 28
  const subtitleCell = sheet.getCell(2, 1)
  subtitleCell.value = subtitle
  subtitleCell.font = { name: 'Arial', size: 11, color: { argb: 'FF8E8E93' } }
  subtitleCell.alignment = { horizontal: 'right', vertical: 'middle' }
}

function addReportRow(sheet: Worksheet, columns: SimpleColumn[], report: TimedReport, rowNumber: number): void {
  const row = sheet.getRow(rowNumber)
  row.values = columns.map((column) => column.valueOf(report))
  row.height = 22
  row.eachCell({ includeEmpty: true }, (cell, column) => {
    if (column > columns.length) return
    const isTime = columns[column - 1].isTime === true
    cell.font = { name: 'Arial', size: 12, bold: isTime }
    cell.alignment = { horizontal: columns[column - 1].isText ? 'right' : 'center', vertical: 'middle' }
    cell.border = { bottom: { style: 'thin', color: { argb: LINE_COLOR } } }
    if ((rowNumber - HEADER_ROW) % 2 === 0) fillCell(cell, STRIPE_COLOR)
  })
  row.getCell(columns.findIndex((column) => column.isTime) + 1).numFmt = DURATION_FORMAT
}
