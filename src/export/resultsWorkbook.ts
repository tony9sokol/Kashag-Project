import type { Workbook, Worksheet } from 'exceljs'
import type { TestData } from '../db/schema'
import { buildSoldierReports, type SoldierReport } from '../scoring/soldierReports'
import { buildResultsColumns, type ResultsColumn } from './resultsColumns'
import { addRawTimesSheet } from './rawTimesSheet'
import { applyTableLayout, toSheetName } from './sheetFormatting'
import { addSummarySheet } from './summarySheet'

const RESULTS_FROZEN_COLUMNS = 2

export function fillResultsWorkbook(workbook: Workbook, testData: TestData, exportDate: Date): void {
  const reports = buildSoldierReports(testData)
  const columns = buildResultsColumns(testData.test.kind)
  const usedSheetNames = new Set<string>()
  addSummarySheet(workbook, testData, reports, exportDate, toSheetName('סיכום', usedSheetNames))
  addResultsSheet(workbook, toSheetName('תוצאות', usedSheetNames), columns, reports)
  for (const company of listReportCompanies(reports)) {
    const companyReports = reports.filter((report) => report.company === company)
    addResultsSheet(workbook, toSheetName(company, usedSheetNames), columns, companyReports)
  }
  addRawTimesSheet(workbook, testData, toSheetName('זמנים גולמיים', usedSheetNames))
}

function addResultsSheet(
  workbook: Workbook,
  name: string,
  columns: ResultsColumn[],
  reports: SoldierReport[],
): Worksheet {
  const sheet = workbook.addWorksheet(name)
  sheet.addRow(columns.map((column) => column.header))
  reports.forEach((report) => addReportRow(sheet, columns, report))
  applyTableLayout(sheet, RESULTS_FROZEN_COLUMNS)
  return sheet
}

function addReportRow(sheet: Worksheet, columns: ResultsColumn[], report: SoldierReport): void {
  const row = sheet.addRow(columns.map((column) => column.valueOf(report)))
  columns.forEach((column, index) => {
    const cell = row.getCell(index + 1)
    if (column.numberFormat) cell.numFmt = column.numberFormat
    column.style?.(cell, report)
  })
}

function listReportCompanies(reports: SoldierReport[]): string[] {
  return [...new Set(reports.map((report) => report.company))]
}
