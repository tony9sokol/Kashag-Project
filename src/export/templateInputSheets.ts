import { isExemptFromPushUps } from '../scoring/pushUps'
import type { Workbook } from 'exceljs'
import type { TestData } from '../db/schema'
import { findStartGroupOfSoldier, getLiveFinishes } from '../db/timerSelectors'
import { secondsToFractionOfDay, toTimeOfDayFraction } from '../lib/timeFormatting'
import type { SoldierReport } from '../scoring/soldierReports'
import { GENDER_LABELS } from './resultsColumns'
import { applyTableLayout, CLOCK_FORMAT, DURATION_FORMAT } from './sheetFormatting'

export function addTemplateInputSheets(workbook: Workbook, testData: TestData, reports: SoldierReport[]): void {
  const names = workbook.addWorksheet('שמות')
  names.addRow(['מספר', 'שם מלא', 'צוות', 'מין (ז/נ)', 'שכיבות סמיכה', 'סימון', 'הנחיות'])
  const strength = workbook.addWorksheet('שכיבות סמיכה')
  strength.addRow(['צוות', 'שם מלא', 'שכיבות סמיכה', 'מספר סיום', null, 'הנחיות'])
  const times = workbook.addWorksheet('זמנים')
  times.addRow([
    'מספר',
    'שעת סיום (בלי נקודתיים)',
    'זמן ריצה',
    'הערה',
    'הנחיות',
    null,
    'קבוצת זינוק',
    'זינוק (בלי נקודתיים)',
    'שעת זינוק',
    null,
    'עזר: שעת סיום',
    'עזר: קבוצת הצוער',
    'עזר: זינוק הקבוצה',
  ])
  const roster = workbook.addWorksheet('איכון')
  roster.addRow(['שם מלא', 'צוות', 'מין (ז/נ)', 'סימון', null, 'הנחיות'])
  for (const { soldier, teamName } of reports) {
    const mark = findStartGroupOfSoldier(soldier)
    const gender = GENDER_LABELS[soldier.gender]
    const pushUps = isExemptFromPushUps(soldier) ? 'פטור' : (soldier.pushUps ?? null)
    if (soldier.bib !== null) names.addRow([soldier.bib, soldier.name, teamName, gender, pushUps, mark])
    strength.addRow([teamName, soldier.name, pushUps, soldier.bib])
    roster.addRow([soldier.name, teamName, gender, mark])
  }
  const reportsByBib = new Map(reports.map((report) => [report.soldier.bib, report]))
  for (const finish of getLiveFinishes(testData.finishes)) {
    const report = reportsByBib.get(finish.bib)
    const row = times.addRow([
      finish.bib,
      clockDigits(finish.finishedAt),
      report?.runSeconds != null && report.score.status !== 'toReview'
        ? secondsToFractionOfDay(report.runSeconds)
        : null,
      report ? report.timingIssue : 'יש זמן, אין שם',
    ])
    row.getCell(3).numFmt = DURATION_FORMAT
    row.getCell(11).value = toTimeOfDayFraction(finish.finishedAt)
    row.getCell(11).numFmt = CLOCK_FORMAT
    row.getCell(12).value = report?.wave?.label ?? null
    const startedAt = report?.wave?.startedAt
    if (startedAt != null) row.getCell(13).value = toTimeOfDayFraction(startedAt)
    row.getCell(13).numFmt = CLOCK_FORMAT
  }
  testData.waves
    .filter(({ cancelledAt }) => cancelledAt === null)
    .sort((first, second) => first.startedAt - second.startedAt)
    .forEach((wave, index) => {
      const row = times.getRow(index + 2)
      row.getCell(7).value = wave.label
      row.getCell(8).value = clockDigits(wave.startedAt)
      row.getCell(9).value = toTimeOfDayFraction(wave.startedAt)
      row.getCell(9).numFmt = CLOCK_FORMAT
    })
  for (const sheet of [names, strength, times, roster]) applyTableLayout(sheet, 2)
}

function clockDigits(timestamp: number): number {
  const time = new Date(timestamp)
  return time.getHours() * 10000 + time.getMinutes() * 100 + time.getSeconds()
}
