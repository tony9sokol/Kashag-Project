import { isFinalTest } from '../scoring/rules/scoreSoldier'
import { isExemptFromPushUps } from '../scoring/pushUps'
import type { Cell, Workbook, Worksheet } from 'exceljs'
import type { TestData } from '../db/schema'
import { getLiveFinishes } from '../db/timerSelectors'
import { secondsToFractionOfDay, toTimeOfDayFraction } from '../lib/timeFormatting'
import { rulesOfTest } from '../scoring/rules/rulesOfTest'
import type { SoldierReport } from '../scoring/soldierReports'
import { describeMissing, finalOutcome, finalStatusLabel, GENDER_LABELS, isExcellentReport } from './resultsColumns'
import { applyPrintSetup, CLOCK_FORMAT, DURATION_FORMAT, fillCell } from './sheetFormatting'

const GOLD = 'FFDDAE38'
const GREEN = 'FF9DBB7B'
const GRAY = 'FFD9D9D9'
const BLUE = 'FFDCEAF3'
const PASS = 'FFFFEB00'
const FAIL = 'FFFF2525'
const BORDER = { style: 'thin', color: { argb: 'FF535353' } } as const
const COMPANY_HEADERS = [
  'מס״ד',
  'תאריך',
  'שימוש פנימי\n(מסגרת/תפקיד)',
  'מ.א',
  'שם משפחה',
  'שם פרטי',
  'מין (ז/נ)',
  'גיל',
  'פטור מריצה?\n(רק במידת הצורך)',
  'פטור מהליכה?\n(רק במידת הצורך)',
  'זמן הזנקה',
  'זמן סיום',
  'זמן ריצה סופי',
  'הערכה ריצה',
  'פטור מכוח?',
  'הישג',
  'הערכת כוח',
  'ציון סופי',
  'הערכה סופית',
  'הערות',
  'מספר קבוצה (1–10)',
]
const COMPANY_WIDTHS = [8, 14, 18, 11, 14, 23, 11, 8, 16, 16, 12, 12, 14, 11, 13, 9, 13, 10, 17, 25, 13]
const TEAM_PALETTES = [
  ['FFF8DEAC', 'FFF1BD63', 'FFD99A36', 'FFA76E29'],
  ['FFE0E7EC', 'FFAFBEC9', 'FF7C94A7', 'FF3C5369'],
  ['FFDEEBD0', 'FFC4D9A9', 'FFA1BE80', 'FF597C47'],
  ['FFF4C7E9', 'FFE79FD9', 'FFD679CA', 'FFA94AA3'],
  ['FFFBE0D6', 'FFF7BCA4', 'FFF28D67', 'FFD16749'],
]
const GENDER_FILL = { M: 'FF478FBF', F: 'FFF3AFDF' } as const

type Colors = Map<string, string>
type ListName = 'מצטיינים' | 'נכשלים' | 'חסרי תוצאה'

export function photoTeamColors(teams: TestData['teams'], companies: string[]): Colors {
  const colors: Colors = new Map()
  companies.forEach((company, companyIndex) => {
    const palette = TEAM_PALETTES[companyIndex % TEAM_PALETTES.length]
    teams
      .filter((team) => team.company === company)
      .sort((first, second) => first.name.localeCompare(second.name, 'he', { numeric: true }))
      .forEach((team, index) => colors.set(team.id, palette[index % palette.length]))
  })
  return colors
}

export function addPhotoCompanySheet(
  workbook: Workbook,
  name: string,
  reports: SoldierReport[],
  data: TestData,
  date: Date,
  colors: Colors,
): void {
  const sheet = workbook.addWorksheet(name, {
    properties: { tabColor: { argb: GOLD } },
    views: [{ rightToLeft: true, state: 'frozen', ySplit: 14, showGridLines: false, zoomScale: 90 }],
  })
  sheet.getColumn(1).width = 3
  COMPANY_WIDTHS.forEach((width, index) => {
    sheet.getColumn(index + 2).width = width
  })
  const rules = rulesOfTest(data.test)
  mergeHeading(sheet, 8, 2, 4, 'ספי מעבר', GRAY)
  for (const [index, label] of ['מין', 'ריצה (00:00:00)', 'שכיבות סמיכה (0–50)'].entries()) {
    tableCell(sheet.getCell(9, index + 2), label, GRAY, true)
  }
  for (const [index, gender] of (['M', 'F'] as const).entries()) {
    const row = index + 10
    tableCell(sheet.getCell(row, 2), gender === 'M' ? 'לוחמים' : 'לוחמות', GRAY, true)
    tableCell(
      sheet.getCell(row, 3),
      secondsToFractionOfDay(rules.thresholdsByGender[gender].thresholdPassUpToSeconds),
      'FFF8D8CA',
      true,
    )
    sheet.getCell(row, 3).numFmt = DURATION_FORMAT
    tableCell(sheet.getCell(row, 4), rules.pushUpsPassFromByGender[gender], 'FFF8D8CA', true)
  }
  for (const [start, end, label] of [
    [2, 9, 'פרטים אישיים'],
    [10, 15, 'ריצת 3000 / הליכה 6 ק״מ (70%)'],
    [16, 18, 'כפיפות ופשיטות מרפקים בסמיכה קדמית (30%)'],
    [19, 22, 'משוקלל (100%)'],
  ] as const)
    mergeHeading(sheet, 13, start, end, label, GRAY)
  sheet.getRow(14).height = 42
  COMPANY_HEADERS.forEach((label, index) => {
    const cell = sheet.getCell(14, index + 2)
    tableCell(cell, label, [2, 4, 14, 15, 18, 19, 20, 21, 22].includes(index + 2) ? GRAY : GREEN, true)
    cell.font = { ...cell.font, color: { argb: 'FF28678F' } }
    cell.alignment = { ...cell.alignment, wrapText: true }
  })

  const finishes = new Map(
    getLiveFinishes(data.finishes)
      .reverse()
      .map((finish) => [finish.bib, finish]),
  )
  const firstFinish = (report: SoldierReport) =>
    report.soldier.bib === null ? undefined : finishes.get(report.soldier.bib)
  const localDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  for (let index = 0; index < Math.max(60, reports.length); index++) {
    const report = reports[index]
    const row = sheet.getRow(index + 15)
    row.height = 17
    for (let column = 2; column <= 22; column++) {
      tableCell(row.getCell(column), null, column === 2 ? GRAY : stripe(index), column === 2 || column === 14)
    }
    if (!report) continue
    const { soldier, score, wave, teamName } = report
    const finish = firstFinish(report)
    row.getCell('B').value = soldier.bib
    row.getCell('C').value = localDate
    row.getCell('C').numFmt = 'dd/mm/yyyy'
    row.getCell('D').value = teamName
    row.getCell('G').value = soldier.name
    row.getCell('G').alignment = { horizontal: 'right', vertical: 'middle', wrapText: true }
    row.getCell('H').value = GENDER_LABELS[soldier.gender]
    fillCell(row.getCell('H'), GENDER_FILL[soldier.gender])
    fillCell(row.getCell('D'), colors.get(soldier.teamId) ?? stripe(index))
    row.getCell('L').value = wave ? toTimeOfDayFraction(wave.startedAt) : null
    row.getCell('M').value = finish ? toTimeOfDayFraction(finish.finishedAt) : null
    row.getCell('N').value = resultTime(report)
    for (const column of ['L', 'M']) row.getCell(column).numFmt = CLOCK_FORMAT
    row.getCell('N').numFmt = DURATION_FORMAT
    if (score.grade !== 'pushUpsOnly' && (score.status === 'passed' || score.status === 'failed')) {
      row.getCell('O').value = score.status === 'passed' ? 'V' : 'X'
      fillCell(row.getCell('O'), score.status === 'passed' ? PASS : FAIL)
    }
    if (score.grade === 'excellent') fillCell(row.getCell('N'), GOLD)
    if (report.pushUps === 'exempt') row.getCell('P').value = 'V'
    if (soldier.pushUps !== null && soldier.pushUps !== undefined && !isExemptFromPushUps(soldier))
      row.getCell('Q').value = soldier.pushUps
    if (report.pushUps === 'passed' || report.pushUps === 'failed') {
      row.getCell('R').value = report.pushUps === 'passed' ? 'V' : 'X'
      fillCell(row.getCell('R'), report.pushUps === 'passed' ? PASS : FAIL)
    }
    row.getCell('S').value = report.finalScore
    if (isExcellentReport(report)) fillCell(row.getCell('S'), GOLD)
    const outcome = finalOutcome(report)
    if (outcome) {
      row.getCell('T').value = outcome === 'passed' ? 'V' : 'X'
      fillCell(row.getCell('T'), outcome === 'passed' ? PASS : FAIL)
    } else {
      row.getCell('T').value = finalStatusLabel(report)
    }
    row.getCell('U').value = companyNote(report, hasRunBegun(data))
    // The template's exemption columns: who walks instead of running, and who does neither.
    const level = soldier.limitedFitnessLevel
    if (level === 1 || level === 2 || level === 3) row.getCell('J').value = 'V'
    if (level === 2 || level === 3 || (level === 1 && score.grade !== 'walking' && isFinalTest(data.test)))
      row.getCell('K').value = 'V'
    row.getCell('U').alignment = { horizontal: 'right', vertical: 'middle', wrapText: true }
  }
  sheet.autoFilter = { from: 'B14', to: 'V' + (14 + Math.max(60, reports.length)) }
  applyPrintSetup(sheet)
  sheet.pageSetup.printTitlesRow = '13:14'
}

export function addPhotoListSheet(
  workbook: Workbook,
  name: ListName,
  companies: string[],
  reports: SoldierReport[],
  colors: Colors,
  hasRunBegun = true,
): void {
  const missing = name === 'חסרי תוצאה'
  const excellent = name === 'מצטיינים'
  // The failed list also shows how many push-ups were done, to see who failed on them.
  const failedList = name === 'נכשלים'
  const heading = missing ? 'FFF1CE73' : GREEN
  const firstColumn = missing || excellent ? 6 : 5
  const secondColumn = missing ? 17 : 16
  const sheet = workbook.addWorksheet(name, {
    properties: { tabColor: { argb: missing ? GRAY : GOLD } },
    views: [{ rightToLeft: true, showGridLines: true, zoomScale: 90 }],
  })
  mergeHeading(sheet, 4, missing ? 12 : 11, missing ? 16 : 15, name, excellent ? GREEN : GOLD, 17)
  const headers = [
    'צוות',
    'מ.א',
    'שם משפחה',
    'שם פרטי',
    'מין (ז/נ)',
    ...(missing
      ? ['פירוט']
      : ['זמן ריצה סופי', ...(failedList ? ['שכיבות סמיכה'] : []), 'כשג כוח', 'ציון סופי']),
  ]
  const widths = [8, 11, 13, 23, 10, missing ? 28 : 13, 10, 10, 10]
  if (companies.length === 0) sheet.getCell('F8').value = 'אין רשומים'
  let top = 8
  for (let pair = 0; pair < companies.length; pair += 2) {
    const blocks = companies.slice(pair, pair + 2).map((company) => ({
      company,
      entries: reports.filter((report) => report.company === company),
    }))
    blocks.forEach(({ company, entries }, position) => {
      const centerLast = excellent && pair > 0 && blocks.length === 1
      const start = centerLast
        ? Math.floor((firstColumn + secondColumn) / 2)
        : position === 0
          ? firstColumn
          : secondColumn
      mergeHeading(sheet, top, start, start + headers.length - 1, `פלוגה ${company}`, heading)
      sheet.getRow(top + 1).height = 29
      headers.forEach((label, index) => {
        const column = sheet.getColumn(start + index)
        column.width = Math.max(column.width ?? 0, widths[index])
        const cell = sheet.getCell(top + 1, start + index)
        tableCell(cell, label, heading, true)
        cell.alignment = { ...cell.alignment, wrapText: true }
      })
      if (entries.length === 0) tableCell(sheet.getCell(top + 2, start), 'אין', stripe(0))
      entries.forEach((report, index) => {
        const row = sheet.getRow(top + 2 + index)
        const { soldier, teamName } = report
        const values = [
          teamName,
          null,
          null,
          soldier.name,
          GENDER_LABELS[soldier.gender],
          ...(missing
            ? [describeMissing(report, hasRunBegun)]
            : [
                resultTime(report),
                ...(failedList ? [pushUpsDone(report)] : []),
                report.pushUpsScore,
                report.finalScore,
              ]),
        ]
        values.forEach((value, offset) => {
          const cell = row.getCell(start + offset)
          tableCell(cell, value, stripe(index), !missing && offset === 5)
          if (offset === 0) fillCell(cell, colors.get(soldier.teamId) ?? stripe(index))
          if (offset === 4) fillCell(cell, GENDER_FILL[soldier.gender])
          if (!missing && offset === 5) {
            cell.numFmt = DURATION_FORMAT
            fillCell(cell, excellent ? GOLD : 'FFF5B3B3')
          }
          if (failedList && offset === 6 && report.pushUps === 'failed') fillCell(cell, 'FFF5B3B3')
        })
      })
    })
    top += Math.max(10, Math.max(...blocks.map(({ entries }) => entries.length)) + 5)
  }
  applyPrintSetup(sheet)
}

// What the note column says. A soldier with no time says first whether they are כ"מ, so a
// gap in the times is clear: a כ"מ 1 still to walk, or a runner with no finish number.
function companyNote(report: SoldierReport, runHasBegun: boolean): string | null {
  const { soldier, score, timingIssue } = report
  const level = soldier.limitedFitnessLevel ?? null
  if (score.grade === 'exempt') return level === 3 ? 'כ"מ 3: לא נבחן' : `כ"מ ${level ?? 2}+0: פטור מהמבחן`
  if (score.grade === 'pushUpsOnly') return `כ"מ ${level ?? 2}: הציון לפי שכיבות בלבד`
  if (score.grade === 'walking' && !timingIssue)
    return score.status === 'passed'
      ? report.pushUps === 'exempt'
        ? 'הליכה ופטור משכיבות: עובר לפי ההליכה'
        : 'הליכה: הציון לפי שכיבות בלבד'
      : 'לא עבר הליכה: נכשל במבחן'
  if (report.runSeconds === null && score.status !== 'toReview') {
    const mark = level === null ? 'לא כ"מ' : `כ"מ ${level}`
    return `${mark} · חסרה ${level === 1 ? 'הליכה' : 'ריצה'}`
  }
  if (level === 0) return timingIssue ?? 'כ"מ 0: ריצה בלבד, פטור משכיבות'
  return runHasBegun ? timingIssue : null
}

function pushUpsDone({ soldier, pushUps }: SoldierReport): number | string | null {
  if (pushUps === 'exempt') return 'פטור'
  return soldier.pushUps ?? null
}

function resultTime({ runSeconds, score }: SoldierReport): number | null {
  return runSeconds === null || score.status === 'toReview' ? null : secondsToFractionOfDay(runSeconds)
}

function stripe(index: number): string {
  return index % 2 === 0 ? BLUE : 'FFFFFFFF'
}

function tableCell(cell: Cell, value: Cell['value'], color: string, bold = false): void {
  cell.value = value
  cell.font = { name: 'Arial', size: 10, bold }
  cell.alignment = { horizontal: 'center', vertical: 'middle' }
  cell.border = { top: BORDER, bottom: BORDER, left: BORDER, right: BORDER }
  fillCell(cell, color)
}

function mergeHeading(
  sheet: Worksheet,
  row: number,
  start: number,
  end: number,
  label: string,
  color: string,
  size = 11,
): void {
  sheet.mergeCells(row, start, row, end)
  const cell = sheet.getCell(row, start)
  tableCell(cell, label, color, true)
  cell.font = { ...cell.font, size }
  sheet.getRow(row).height = size >= 17 ? 26 : 19
}

// Strength can come before the run: until a finish is recorded, a missing finish number is
// not a problem yet.
export function hasRunBegun(data: TestData): boolean {
  return getLiveFinishes(data.finishes).length > 0
}
