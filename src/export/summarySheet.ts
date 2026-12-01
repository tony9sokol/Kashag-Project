import type { Workbook, Worksheet } from 'exceljs'
import type { TestData } from '../db/schema'
import { formatDayMonthYear } from '../lib/timeFormatting'
import type { SoldierReport } from '../scoring/soldierReports'
import { STATUS_LABELS } from '../scoring/types'
import { applyPrintSetup, fitColumnWidths, PERCENT_FORMAT } from './sheetFormatting'
import { calculatePassRates, countStatuses, type GroupPassRate } from './summary'

export function addSummarySheet(
  workbook: Workbook,
  testData: TestData,
  reports: SoldierReport[],
  exportDate: Date,
  name: string,
): void {
  const sheet = workbook.addWorksheet(name, { views: [{ rightToLeft: true }] })
  addTitleRows(sheet, testData, exportDate)
  addCountRows(sheet, reports)
  addPassRateTable(
    sheet,
    'פלוגה',
    calculatePassRates(reports, (report) => report.company),
  )
  fitColumnWidths(sheet)
  applyPrintSetup(sheet)
}

function addTitleRows(sheet: Worksheet, testData: TestData, exportDate: Date): void {
  sheet.addRow([testData.test.name]).font = { bold: true, size: 14 }
  sheet.addRow(['תאריך', formatDayMonthYear(exportDate)])
  sheet.addRow([])
}

function addCountRows(sheet: Worksheet, reports: SoldierReport[]): void {
  const counts = countStatuses(reports)
  sheet.addRow(['רשומים', counts.registered])
  sheet.addRow(['סיימו ריצה', counts.finished])
  sheet.addRow(['עברו', counts.passed])
  sheet.addRow(['נכשלו', counts.failed])
  sheet.addRow([STATUS_LABELS.missingResults, counts.missingResults])
  sheet.addRow([STATUS_LABELS.toReview, counts.toReview])
  sheet.addRow([])
}

function addPassRateTable(sheet: Worksheet, groupHeader: string, passRates: GroupPassRate[]): void {
  sheet.addRow([groupHeader, 'רשומים', 'עברו', 'אחוז מעבר']).font = { bold: true }
  for (const passRate of passRates) {
    const row = sheet.addRow([passRate.name, passRate.registered, passRate.passed, passRate.passRate])
    row.getCell(4).numFmt = PERCENT_FORMAT
  }
  sheet.addRow([])
}
