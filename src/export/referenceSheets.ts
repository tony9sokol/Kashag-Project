import type { Workbook } from 'exceljs'
import type { Team, Test } from '../db/schema'
import { secondsToFractionOfDay, toTimeOfDayFraction } from '../lib/timeFormatting'
import { rulesOfTest } from '../scoring/rules/rulesOfTest'
import { SCORE_AFTER_LAST_STEP } from '../scoring/rules/runScoring'
import { GENDER_LABELS } from './resultsColumns'
import { GROUP_SUMMARY_HEADERS, summarizeGroup } from './summary'
import type { SoldierReport } from '../scoring/soldierReports'
import {
  applyTableLayout,
  CLOCK_FORMAT,
  DURATION_FORMAT,
  fitColumnWidths,
  PERCENT_FORMAT,
  styleHeadingCell,
  styleHeadingRow,
} from './sheetFormatting'

export function addAchievementSheet(workbook: Workbook, test: Test): void {
  const rules = rulesOfTest(test)
  const sheet = workbook.addWorksheet('טבלאות הישג', {
    views: [{ rightToLeft: true, state: 'frozen', ySplit: 2 }],
    properties: { tabColor: { argb: 'FF79A455' } },
  })
  sheet.addRow([
    'ריצה 3000 מ׳ בנים',
    '',
    '',
    '',
    'ריצה 3000 מ׳ בנות',
    '',
    '',
    '',
    'שכיבות סמיכה בנים',
    '',
    '',
    'שכיבות סמיכה בנות',
  ])
  sheet.mergeCells('A1:C1')
  sheet.mergeCells('E1:G1')
  sheet.mergeCells('I1:J1')
  sheet.mergeCells('L1:M1')
  sheet.addRow(['מ-', 'עד', 'ציון', '', 'מ-', 'עד', 'ציון', '', 'חזרות', 'ציון', '', 'חזרות', 'ציון'])
  for (const address of ['A1', 'E1', 'I1', 'L1']) styleHeadingCell(sheet.getCell(address), 'FF1B4331', 12)
  sheet.getRow(1).height = 28
  styleHeadingRow(sheet, 2, 'FF2C6A4F')

  for (const [gender, start] of [
    ['M', 1],
    ['F', 5],
  ] as const) {
    let fromSeconds = 0
    rules.runScoreStepsByGender[gender].forEach(({ upToSeconds, score }, index) => {
      const row = sheet.getRow(index + 3)
      row.getCell(start).value = secondsToFractionOfDay(fromSeconds)
      row.getCell(start + 1).value = secondsToFractionOfDay(upToSeconds)
      row.getCell(start + 2).value = score
      fromSeconds = upToSeconds + 1
    })
    if (fromSeconds <= rules.walkingAboveSeconds) {
      const fallback = sheet.getRow(rules.runScoreStepsByGender[gender].length + 3)
      fallback.getCell(start).value = secondsToFractionOfDay(fromSeconds)
      fallback.getCell(start + 1).value = secondsToFractionOfDay(rules.walkingAboveSeconds)
      fallback.getCell(start + 2).value = SCORE_AFTER_LAST_STEP
    }
  }
  // Push-ups: one row per count, as in the staff tables, from 0 up to full score.
  for (const [gender, start] of [
    ['M', 9],
    ['F', 12],
  ] as const) {
    const steps = rules.pushUpsScoreStepsByGender[gender]
    if (!steps) {
      sheet.getRow(3).getCell(start).value = 'אין עדיין טבלה'
      continue
    }
    const fullFrom = steps[0].fromReps
    for (let reps = 0; reps <= fullFrom; reps++) {
      const row = sheet.getRow(reps + 3)
      row.getCell(start).value = reps === fullFrom ? `${reps}+` : reps
      row.getCell(start + 1).value = steps.find((step) => reps >= step.fromReps)?.score ?? 0
    }
  }
  for (const column of [1, 2, 5, 6]) {
    sheet.getColumn(column).eachCell((cell) => {
      if (typeof cell.value === 'number') cell.numFmt = DURATION_FORMAT
    })
  }
  fitColumnWidths(sheet)
}

export function addSettingsSheet(workbook: Workbook, test: Test, teams: Team[]): void {
  const rules = rulesOfTest(test)
  const sheet = workbook.addWorksheet('הגדרות', { views: [{ rightToLeft: true }] })
  sheet.getCell('A1').value = 'הגדרות: כאן משנים זמני סף ושיוך צוותים לפלוגות'
  sheet.mergeCells('A1:F1')
  styleHeadingCell(sheet.getCell('A1'))
  sheet.getRow(3).values = ['מין', 'מצטיין עד', 'עובר עד', 'עובר סף עד', 'הליכה מעל']
  for (const [index, gender] of (['M', 'F'] as const).entries()) {
    const thresholds = rules.thresholdsByGender[gender]
    const row = sheet.getRow(index + 4)
    row.values = [
      GENDER_LABELS[gender],
      ...[
        thresholds.excellentUpToSeconds,
        thresholds.passUpToSeconds,
        thresholds.thresholdPassUpToSeconds,
        rules.walkingAboveSeconds,
      ].map(secondsToFractionOfDay),
    ]
    for (let column = 2; column <= 5; column++) row.getCell(column).numFmt = DURATION_FORMAT
  }
  sheet.mergeCells('H2:I2')
  sheet.getCell('H2').value = 'ציון סופי'
  styleHeadingCell(sheet.getCell('H2'))
  sheet.getCell('H3').value = 'משקל ריצה'
  sheet.getCell('H4').value = 'משקל שכיבות סמיכה'
  sheet.getCell('I3').value = 0.7
  sheet.getCell('I4').value = 0.3
  sheet.getCell('F3').value = 'משקלי הציון הסופי מתועדים לפי התבנית. הייצוא מציג את הגדרות המבחן בזמן ההפקה.'
  sheet.getCell('H5').value = 'הליכה עוברת עד'
  sheet.getCell('I5').value = secondsToFractionOfDay(rules.walkingPassUpToSeconds)
  sheet.getCell('I5').numFmt = DURATION_FORMAT
  sheet.getRow(8).values = ['צוות', 'פלוגה', 'מצבה']
  teams.forEach((team) => sheet.addRow([team.name, team.company]))
  styleHeadingRow(sheet, 3)
  styleHeadingRow(sheet, 8)
  fitColumnWidths(sheet)
}

export function addTeamSheet(workbook: Workbook, teams: Team[], reports: SoldierReport[]): void {
  const sheet = workbook.addWorksheet('צוותים')
  sheet.addRow(['צוות', 'פלוגה', ...GROUP_SUMMARY_HEADERS, 'דירוג גדודי'])
  for (const team of teams) {
    const members = reports.filter(({ soldier }) => soldier.teamId === team.id)
    const row = sheet.addRow([team.name, team.company, ...summarizeGroup(members)])
    row.getCell(7).numFmt = DURATION_FORMAT
    row.getCell(8).numFmt = DURATION_FORMAT
    row.getCell(13).numFmt = PERCENT_FORMAT
  }
  applyTableLayout(sheet, 2)
}

export function addWaveSheet(workbook: Workbook, reports: SoldierReport[]): void {
  const sheet = workbook.addWorksheet('גלי הזנקה')
  sheet.addRow(['גל הזנקה', 'תווית', 'שעת הזנקה', 'מספר סיום', 'שם', 'צוות', 'פלוגה'])
  const assigned = reports
    .filter(({ wave }) => wave !== null)
    .sort((first, second) => first.wave!.waveNumber - second.wave!.waveNumber)
  for (const { wave, soldier, teamName, company } of assigned) {
    if (!wave) continue
    const row = sheet.addRow([
      wave.waveNumber,
      wave.label,
      toTimeOfDayFraction(wave.startedAt),
      soldier.bib,
      soldier.name,
      teamName,
      company,
    ])
    row.getCell(3).numFmt = CLOCK_FORMAT
  }
  applyTableLayout(sheet, 1)
}
