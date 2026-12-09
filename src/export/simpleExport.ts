import type { Workbook, Worksheet } from 'exceljs'
import type { TestData } from '../db/schema'
import { getFirstStartTime } from '../db/timerSelectors'
import { shareOrDownload } from '../lib/shareOrDownload'
import { formatDayMonthYear, secondsToFractionOfDay } from '../lib/timeFormatting'
import { buildSoldierReports, type SoldierReport } from '../scoring/soldierReports'
import { buildExportFileName } from './exportResults'
import { DURATION_FORMAT, fillCell, styleHeadingRow } from './sheetFormatting'

const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const HEADERS = ['שם מלא', 'צוות', 'פלוגה', 'זמן']
const COLUMN_WIDTHS = [26, 9, 9, 11]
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

type TimedReport = SoldierReport & { runSeconds: number }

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
  addTitle(sheet, testData.test.name, `תאריך ${formatDayMonthYear(testDate)} · ${reports.length} עם זמן`)
  sheet.getRow(HEADER_ROW).values = HEADERS
  styleHeadingRow(sheet, HEADER_ROW)
  reports.forEach((report, index) => addReportRow(sheet, report, HEADER_ROW + 1 + index))
  COLUMN_WIDTHS.forEach((width, index) => (sheet.getColumn(index + 1).width = width))
  sheet.getRow(HEADER_ROW).eachCell((cell, column) => {
    cell.alignment = { horizontal: column === 1 ? 'right' : 'center', vertical: 'middle' }
  })
  if (reports.length > 0)
    sheet.autoFilter = { from: { row: HEADER_ROW, column: 1 }, to: { row: HEADER_ROW, column: HEADERS.length } }
}

function addTitle(sheet: Worksheet, title: string, subtitle: string): void {
  sheet.mergeCells(1, 1, 1, HEADERS.length)
  sheet.mergeCells(2, 1, 2, HEADERS.length)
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

function addReportRow(sheet: Worksheet, report: TimedReport, rowNumber: number): void {
  const row = sheet.getRow(rowNumber)
  row.values = [report.soldier.name, report.teamName, report.company, secondsToFractionOfDay(report.runSeconds)]
  row.height = 22
  row.eachCell((cell, column) => {
    cell.font = { name: 'Arial', size: 12, bold: column === 4 }
    cell.alignment = { horizontal: column === 1 ? 'right' : 'center', vertical: 'middle' }
    cell.border = { bottom: { style: 'thin', color: { argb: LINE_COLOR } } }
    if ((rowNumber - HEADER_ROW) % 2 === 0) fillCell(cell, STRIPE_COLOR)
  })
  row.getCell(4).numFmt = DURATION_FORMAT
}
