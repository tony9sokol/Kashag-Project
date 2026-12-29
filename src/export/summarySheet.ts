import { isExcellentFinal } from '../scoring/pushUps'
import type { Workbook, Worksheet } from 'exceljs'
import type { TestData } from '../db/schema'
import { formatDayMonthYear } from '../lib/timeFormatting'
import type { SoldierReport } from '../scoring/soldierReports'
import {
  applyPrintSetup,
  DURATION_FORMAT,
  fitColumnWidths,
  PERCENT_FORMAT,
  styleHeadingCell,
  styleHeadingRow,
} from './sheetFormatting'
import { countStatuses, GROUP_SUMMARY_HEADERS, hasAnyResult, hasStrength, summarizeGroup } from './summary'
import { finalOutcome } from './resultsColumns'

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
  const companies = [
    ...new Set([...testData.teams.map(({ company }) => company), ...reports.map(({ company }) => company)]),
  ]
  addSection(sheet, 'דירוג פלוגות (לפי ציון סופי ממוצע)')
  addGroupHeaders(sheet, 'פלוגה', 'דירוג')
  for (const company of companies) {
    addGroupRow(
      sheet,
      company,
      reports.filter((report) => report.company === company),
    )
  }
  sheet.addRow([])
  addSection(sheet, 'פירוט לפי פלוגה')
  for (const company of companies) {
    addSection(sheet, `פלוגה ${company}`)
    addGroupHeaders(sheet, 'צוות', 'דירוג גדודי')
    for (const team of testData.teams.filter((item) => item.company === company)) {
      addGroupRow(
        sheet,
        team.name,
        reports.filter(({ soldier }) => soldier.teamId === team.id),
      )
    }
  }
  fitColumnWidths(sheet)
  applyPrintSetup(sheet)
}

function addTitleRows(sheet: Worksheet, testData: TestData, exportDate: Date): void {
  // The battalion only when the whole list is of one battalion.
  const battalions = new Set(
    testData.soldiers.map(
      (soldier) => soldier.battalion ?? testData.teams.find((team) => team.id === soldier.teamId)?.battalion ?? null,
    ),
  )
  const [battalion] = battalions
  sheet.addRow([battalions.size === 1 && battalion ? `סיכום כש"ג, גדוד ${battalion}` : 'סיכום כש"ג'])
  sheet.mergeCells('A1:N1')
  styleHeadingCell(sheet.getCell('A1'), 'FF1B4331', 18)
  sheet.getRow(1).height = 34
  sheet.addRow([testData.test.name + ' · ' + formatDayMonthYear(exportDate)])
  sheet.mergeCells('A2:N2')
}

function addCountRows(sheet: Worksheet, reports: SoldierReport[]): void {
  const counts = countStatuses(reports)
  const grades = (['excellent', 'pass', 'thresholdPass', 'fail', 'walking'] as const).map(
    (grade) => reports.filter(({ score }) => score.grade === grade).length,
  )
  const passed = grades[0] + grades[1] + grades[2]
  const tested = passed + grades[3]
  const outcomes = {
    passed: reports.filter((report) => finalOutcome(report) === 'passed').length,
    failed: reports.filter((report) => finalOutcome(report) === 'failed').length,
  }
  sheet.addRow([
    'רשומים',
    'עם זמן',
    'מצטיין',
    'עובר',
    'עובר סף',
    'לא עבר',
    'הליכה',
    'אחוז עוברים',
    'לא נבחנו',
    'דורש טיפול',
    'עם כוח',
    'עברו (סופי)',
    'לא עברו (סופי)',
    'ממתינים לחלק',
    'מצטיינים (95+)',
  ])
  styleHeadingRow(sheet, 3)
  const row = sheet.addRow([
    counts.registered,
    counts.finished,
    ...grades,
    tested ? passed / tested : null,
    reports.filter((report) => !hasAnyResult(report)).length,
    counts.toReview,
    reports.filter(hasStrength).length,
    outcomes.passed,
    outcomes.failed,
    reports.filter(
      (report) => hasAnyResult(report) && finalOutcome(report) === null && report.score.status !== 'exempt',
    ).length,
    reports.filter(({ finalScore, soldier }) => isExcellentFinal(finalScore, soldier)).length,
  ])
  row.getCell(8).numFmt = PERCENT_FORMAT
  sheet.addRow([])
}

function addSection(sheet: Worksheet, title: string): void {
  const row = sheet.addRow([title])
  sheet.mergeCells(row.number, 1, row.number, 14)
  styleHeadingCell(row.getCell(1))
  row.height = 24
}

function addGroupHeaders(sheet: Worksheet, group: string, rank: string): void {
  const row = sheet.addRow([group, ...GROUP_SUMMARY_HEADERS, rank])
  styleHeadingRow(sheet, row.number, 'FF2C6A4F')
}

function addGroupRow(sheet: Worksheet, label: string, reports: SoldierReport[]): void {
  const row = sheet.addRow([label, ...summarizeGroup(reports)])
  row.getCell(6).numFmt = DURATION_FORMAT
  row.getCell(7).numFmt = DURATION_FORMAT
  row.getCell(12).numFmt = PERCENT_FORMAT
}
