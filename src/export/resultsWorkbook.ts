import type { Row, Workbook, Worksheet } from 'exceljs'
import type { TestData } from '../db/schema'
import { buildSoldierReports, type SoldierReport } from '../scoring/soldierReports'
import { addAchievementSheet, addSettingsSheet, addTeamSheet, addWaveSheet } from './referenceSheets'
import { RESULTS_COLUMNS, LIST_COLUMNS, ISSUE_COLUMNS, type ResultsColumn } from './resultsColumns'
import { addPhotoCompanySheet, addPhotoListSheet, photoTeamColors } from './photoLayout'
import { addRawTimesSheet } from './rawTimesSheet'
import {
  applyHebrewLayout,
  styleHeadingCell,
  applyPrintSetup,
  applyTableLayout,
  fillCell,
  fitColumnWidths,
  toSheetName,
} from './sheetFormatting'
import { addTemplateInputSheets } from './templateInputSheets'
import { addSummarySheet } from './summarySheet'

const TEAM_COLORS = ['FFDDEBF7', 'FFE2EFDA', 'FFFCE4D6', 'FFE4DFEC', 'FFFFF2CC', 'FFDDEDEE']
const SHEET_NAMES = [
  'סיכום',
  'צוותים',
  'מצטיינים',
  'נכשלים',
  'חסרי תוצאה',
  'תוצאות',
  'זמנים גולמיים',
  'גלי הזנקה',
  'טבלאות הישג',
  'שמות',
  'שכיבות סמיכה',
  'זמנים',
  'איכון',
  'הגדרות',
  'רשימות',
]

export function fillResultsWorkbook(workbook: Workbook, testData: TestData, exportDate: Date): void {
  const reports = buildSoldierReports(testData)
  const companies = [...new Set(reports.map((report) => report.company))]
  const usedSheetNames = new Set(['history', ...SHEET_NAMES.map((name) => name.toLowerCase())])
  const teamColors = new Map(testData.teams.map((team, index) => [team.id, TEAM_COLORS[index % TEAM_COLORS.length]]))

  const excellent = reports
    .filter(({ score }) => score.grade === 'excellent')
    .sort((first, second) => first.runSeconds! - second.runSeconds!)
  const failed = reports
    .filter(({ score }) => score.status === 'failed')
    .sort((first, second) => second.runSeconds! - first.runSeconds!)
  const missing = reports.filter(({ score }) => score.status === 'missingResults' || score.status === 'toReview')
  const photoColors = photoTeamColors(testData.teams, companies)
  for (const company of companies) {
    addPhotoCompanySheet(
      workbook,
      toSheetName(company, usedSheetNames),
      reports.filter((report) => report.company === company),
      testData,
      exportDate,
      photoColors,
    )
  }
  addPhotoListSheet(workbook, 'מצטיינים', companies, excellent, photoColors)
  addPhotoListSheet(workbook, 'נכשלים', companies, failed, photoColors)
  addPhotoListSheet(workbook, 'חסרי תוצאה', companies, missing, photoColors)
  const supportStart = workbook.worksheets.length
  addAchievementSheet(workbook, testData.test)

  addSummarySheet(workbook, testData, reports, exportDate, 'סיכום')
  addTeamSheet(workbook, testData.teams, reports)
  const lists = workbook.addWorksheet('רשימות', { views: [{ rightToLeft: true, state: 'frozen', ySplit: 2 }] })
  writeListBlock(lists, 1, 'לא עברו (מהאיטי למהיר)', LIST_COLUMNS, failed, teamColors, 'FF9A3026')
  writeListBlock(lists, 7, 'מצטיינים (מהמהיר לאיטי)', LIST_COLUMNS, excellent, teamColors, 'FF2C6A4F')
  writeListBlock(lists, 13, 'דורש טיפול (חסר נתון או סימון לבדיקה)', ISSUE_COLUMNS, missing, teamColors, 'FF2C6A4F')
  fitColumnWidths(lists)
  for (const column of [6, 12]) lists.getColumn(column).width = 3
  applyPrintSetup(lists)

  const results = workbook.addWorksheet('תוצאות')
  results.addRow(RESULTS_COLUMNS.map((column) => column.header))
  reports.forEach((report) => writeReport(results.addRow([]), 1, RESULTS_COLUMNS, report))
  applyTableLayout(results, 2)

  addTemplateInputSheets(workbook, testData, reports)
  addSettingsSheet(workbook, testData.test, testData.teams)
  addRawTimesSheet(workbook, testData, 'זמנים גולמיים')
  addWaveSheet(workbook, reports)
  workbook.worksheets.slice(supportStart).forEach(applyHebrewLayout)
}

function writeReport(
  row: Row,
  firstColumn: number,
  columns: ResultsColumn[],
  report: SoldierReport,
  teamColors?: Map<string, string>,
  rowIndex = 0,
): void {
  columns.forEach((column, index) => {
    const cell = row.getCell(firstColumn + index)
    cell.value = column.valueOf(report)
    if (column.numberFormat && typeof cell.value === 'number') cell.numFmt = column.numberFormat
    if (teamColors) {
      fillCell(cell, rowIndex % 2 === 0 ? 'FFFFFFFF' : 'FFEAF6FC')
      const teamColor = teamColors.get(report.soldier.teamId)
      if (column.header === 'צוות' && teamColor) fillCell(cell, teamColor)
    }
    column.style?.(cell, report)
  })
}

function writeListBlock(
  sheet: Worksheet,
  firstColumn: number,
  title: string,
  columns: ResultsColumn[],
  reports: SoldierReport[],
  teamColors: Map<string, string>,
  headingColor: string,
): void {
  writeBanner(sheet, 1, firstColumn, columns.length, title)
  sheet.getRow(2).height = 25
  columns.forEach((column, offset) => {
    const cell = sheet.getCell(2, firstColumn + offset)
    cell.value = column.header
    styleHeadingCell(cell, headingColor)
  })
  if (reports.length === 0) sheet.getCell(3, firstColumn).value = 'אין'
  reports.forEach((report, index) =>
    writeReport(sheet.getRow(index + 3), firstColumn, columns, report, teamColors, index),
  )
}

function writeBanner(sheet: Worksheet, row: number, start: number, width: number, value: string): void {
  sheet.mergeCells(row, start, row, start + width - 1)
  const cell = sheet.getCell(row, start)
  cell.value = value
  styleHeadingCell(cell, 'FF1B4331', 12)
  sheet.getRow(row).height = 28
}
