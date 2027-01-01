import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'
import type { TestData } from '../db/schema'
import { buildExportFileName, buildResultsFile } from './exportResults'

const START_TIME = new Date(2026, 11, 1, 8, 0, 0).getTime()

const testData: TestData = {
  test: {
    id: 'test',
    name: 'מחזור מרץ',
    kind: 'alon',
    status: 'open',
    createdAt: START_TIME,
    timerDeviceId: null,
    timerEndedAt: null,
  },
  teams: [
    { id: 'team-1', testId: 'test', name: '11', company: 'א' },
    { id: 'team-2', testId: 'test', name: '21', company: 'ב' },
  ],
  soldiers: [
    {
      id: 'first',
      testId: 'test',
      bib: 1,
      name: 'דנה כהן',
      teamId: 'team-1',
      gender: 'F',
      isPraying: false,
      limitedFitnessLevel: null,
      updatedAt: 0,
    },
    {
      id: 'second',
      testId: 'test',
      bib: 2,
      name: 'אורי לוי',
      teamId: 'team-2',
      gender: 'M',
      isPraying: false,
      limitedFitnessLevel: null,
      updatedAt: 0,
    },
  ],
  waves: [
    {
      id: 'wave',
      testId: 'test',
      waveNumber: 1,
      label: 'א, ב',
      teamIds: ['team-1', 'team-2'],
      markGroups: [],
      startedAt: START_TIME,
      cancelledAt: null,
    },
  ],
  finishes: [
    { id: 'finish', testId: 'test', bib: 1, finishedAt: START_TIME + 725_000, deviceId: 'device', deletedAt: null },
  ],
}

async function readWorkbook(data = testData): Promise<ExcelJS.Workbook> {
  const file = await buildResultsFile(data, new Date(START_TIME))
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await file.arrayBuffer())
  return workbook
}

describe('buildResultsFile', () => {
  it('has summary, results, one sheet per company and raw times', async () => {
    const workbook = await readWorkbook()
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([
      'א',
      'ב',
      'מצטיינים',
      'נכשלים',
      'חסרי תוצאה',
      'טבלאות הישג',
      'סיכום',
      'צוותים',
      'רשימות',
      'תוצאות',
      'שמות',
      'שכיבות סמיכה',
      'זמנים',
      'איכון',
      'הגדרות',
      'זמנים גולמיים',
      'גלי הזנקה',
    ])
  })

  it('exports companies with case-insensitive collisions and reserved worksheet names', async () => {
    const companies = ["'alpha'", 'Alpha', 'History', 'תוצאות']
    const workbook = await readWorkbook({
      ...testData,
      teams: companies.map((company, index) => ({ ...testData.teams[0], id: String(index), company })),
      soldiers: companies.map((_, index) => ({ ...testData.soldiers[0], id: String(index), teamId: String(index) })),
    })
    const companySheets = workbook.worksheets.slice(0, 4)
    expect(companySheets.map(({ name }) => name.toLowerCase())).toEqual(
      expect.arrayContaining(['alpha', 'alpha 2', 'history 2', 'תוצאות 2']),
    )
  })

  it('formats the results sheet for filtering and printing', async () => {
    const sheet = (await readWorkbook()).getWorksheet('תוצאות')
    if (!sheet) throw new Error('Missing results sheet')
    expect(sheet.views[0]).toMatchObject({ rightToLeft: true, state: 'frozen', xSplit: 2, ySplit: 1 })
    expect(sheet.autoFilter).toBeTruthy()
    expect(sheet.pageSetup.orientation).toBe('landscape')
  })

  it('writes run time as a number formatted mm:ss and colours grades', async () => {
    const sheet = (await readWorkbook()).getWorksheet('תוצאות')
    if (!sheet) throw new Error('Missing results sheet')
    const headers = (sheet.getRow(1).values as string[]).slice(1)
    const firstRow = sheet.getRow(2)
    const runCell = firstRow.getCell(headers.indexOf('זמן') + 1)
    const statusCell = firstRow.getCell(headers.indexOf('סטטוס סופי') + 1)
    expect(firstRow.getCell(2).value).toBe('דנה כהן')
    expect(runCell.value).toEqual(new Date(Date.UTC(1899, 11, 30, 0, 12, 5)))
    expect(runCell.numFmt).toBe('hh:mm:ss')
    expect(headers).toEqual([
      'מספר',
      'שם',
      'צוות',
      'פלוגה',
      'מין',
      'סוג',
      'זמן',
      'תוצאה',
      'שכיבות סמיכה',
      'ציון ריצה',
      'ציון שכיבות',
      'מסלול',
      '2×150',
      'ציון 2×150',
      'מתח',
      'ציון מתח',
      'מקבילים / חזה',
      'ציון מקבילים / חזה',
      'טראפ בר',
      'ציון טראפ בר',
      'ציון סף',
      'ציון סופי',
      'סטטוס סופי',
    ])
    expect(firstRow.getCell('E').value).toBe('נ')
    expect(sheet.getCell('E3').value).toBe('ז')
    expect(firstRow.getCell('I').value).toBeNull()
    expect(firstRow.getCell('L').value).toBeNull()
    expect(statusCell.value).toBe('ממתין לשכיבות')
    expect(statusCell.fill).toMatchObject({ type: 'pattern', pattern: 'solid' })
  })

  it('fills push-ups, their score, and the weighted final score', async () => {
    const soldiers = testData.soldiers.map((soldier, index) => (index === 0 ? { ...soldier, pushUps: 20 } : soldier))
    const workbook = await readWorkbook({ ...testData, soldiers })
    const sheet = workbook.getWorksheet('תוצאות')!
    const headers = (sheet.getRow(1).values as string[]).slice(1)
    const row = [...Array(sheet.rowCount).keys()]
      .map((index) => sheet.getRow(index + 1))
      .find((candidate) => String(candidate.getCell(2).value) === soldiers[0].name)!
    const cell = (header: string) => row.getCell(headers.indexOf(header) + 1).value
    expect(cell('שכיבות סמיכה')).toBe(20)
    const runScore = cell('ציון ריצה') as number
    const strength = soldiers[0].gender === 'M' ? 70 : 90
    expect(cell('ציון שכיבות')).toBe(strength)
    expect(cell('ציון סופי')).toBe(Math.round(runScore * 0.7 + strength * 0.3))
    const tables = workbook.getWorksheet('טבלאות הישג')!
    expect(tables.getCell('I3').value).toBe(0)
    expect(tables.getCell('J14').value).toBe(40)
    expect(tables.getCell('I39').value).toBe('36+')
    expect(tables.getCell('M5').value).toBe(40)
    expect(tables.getCell('L33').value).toBe('30+')
  })

  it('says in a company sheet whether a soldier with no time is כ"מ, and what is missing', async () => {
    const base = scoringScenarios()
    const extra = [
      { id: 'walker', name: 'ו. כ"מ 1 בלי הליכה', limitedFitnessLevel: 1 },
      { id: 'plain', name: 'ז. לא כ"מ בלי ריצה', limitedFitnessLevel: null },
      { id: 'notTested', name: 'ח. כ"מ 3', limitedFitnessLevel: 3 },
    ].map((each) => ({ ...base.soldiers[0], ...each, bib: null }))
    const workbook = await readWorkbook({ ...base, soldiers: [...base.soldiers, ...extra] as TestData['soldiers'] })
    const company = workbook.getWorksheet('א')!
    const rows = [...Array(company.rowCount).keys()].map((index) => company.getRow(index + 1))
    const noteOf = (name: string) => rows.find((row) => row.getCell('G').value === name)!
    expect(noteOf('ו. כ"מ 1 בלי הליכה').getCell('U').value).toBe('כ"מ 1 · חסרה הליכה')
    expect(noteOf('ו. כ"מ 1 בלי הליכה').getCell('J').value).toBe('V')
    expect(noteOf('ז. לא כ"מ בלי ריצה').getCell('U').value).toBe('לא כ"מ · חסרה ריצה')
    expect(noteOf('ח. כ"מ 3').getCell('U').value).toBe('כ"מ 3: לא נבחן')
    expect(noteOf('ח. כ"מ 3').getCell('K').value).toBe('V')
  })

  it('uses effective thresholds and separates missing times from review and failure in company blocks', async () => {
    const workbook = await readWorkbook(scoringScenarios())
    const company = workbook.getWorksheet('א')!
    expect(company.views[0]).toMatchObject({ rightToLeft: true, ySplit: 14, showGridLines: false })
    expect(company.properties.tabColor?.argb).toBe('FFDDAE38')
    expect(company.getCell('B13').value).toBe('פרטים אישיים')
    expect(company.getCell('I13').master.address).toBe('B13')
    expect(company.getCell('V13').master.address).toBe('S13')
    expect(company.getCell('B14').value).toBe('מס״ד')
    expect(company.getCell('N14').value).toBe('זמן ריצה סופי')
    expect(company.getCell('O14').value).toBe('הערכה ריצה')
    expect(company.getCell('U14').value).toBe('הערות')
    expect(company.getCell('H16').value).toBe('ז')
    expect(workbook.getWorksheet('שמות')?.getCell('D1').value).toBe('מין (ז/נ)')
    expect(workbook.getWorksheet('איכון')?.getCell('C1').value).toBe('מין (ז/נ)')
    expect(workbook.getWorksheet('הגדרות')?.getCell('A4').value).toBe('ז')
    expect(company.getCell('G15').alignment).toMatchObject({ horizontal: 'right' })
    expect(company.getCell('O15').alignment).toMatchObject({ horizontal: 'center' })
    expect(company.getCell('N15').numFmt).toBe('hh:mm:ss')
    expect(company.getCell('N15').border.bottom?.style).toBe('thin')
    expect(company.getCell('F15').value).toBeNull()
    expect(company.getCell('S15').value).toBeNull()
    expect(company.getCell('O15').value).toBe('V')
    expect(company.getCell('O16').value).toBe('V')
    expect(company.getCell('O17').value).toBe('X')
    expect(company.getCell('O18').value).toBe('V')
    expect(company.getCell('U18').value).toBeNull()
    expect(company.getCell('N19').value).toBeNull()
    expect(company.getCell('T19').value).toBe('לבדיקה')
    const color = (cell: string) => company.getCell(cell).fill
    expect(color('N15')).toMatchObject({ fgColor: { argb: 'FFDDAE38' } })
    expect(color('O15')).toMatchObject({ fgColor: { argb: 'FFFFEB00' } })
    expect(color('O17')).toMatchObject({ fgColor: { argb: 'FFFF2525' } })
    expect(color('H15')).toMatchObject({ fgColor: { argb: 'FFF3AFDF' } })
    expect(color('H16')).toMatchObject({ fgColor: { argb: 'FF478FBF' } })
    expect(color('D15')).toEqual(color('D16'))
    expect(color('G15')).not.toEqual(color('G16'))
    // מצטיינים is by the final score, so without push-ups nobody is on it yet.
    expect(workbook.getWorksheet('מצטיינים')?.getCell('I10').value).toBeNull()
    expect(workbook.getWorksheet('נכשלים')?.getCell('H10').value).toBe('ג. מעבר לסף')
    // The failed list also shows the push-ups done.
    const failed = workbook.getWorksheet('נכשלים')!
    expect(failed.getCell('K9').value).toBe('שכיבות סמיכה')
    expect(failed.getCell('L9').value).toBe('כשג כוח')
    const missing = workbook.getWorksheet('חסרי תוצאה')!
    // The list is by the final result: a soldier who ran but has no push-ups yet is on it too.
    const missingRows = [...Array(missing.rowCount).keys()].map((index) => missing.getRow(index + 1))
    const detailOf = (name: string) => missingRows.find((row) => row.getCell('I').value === name)?.getCell('K').value
    expect(detailOf('ה. חסרה הזנקה')).toBe('יש סיום, חסרה הזנקה')
    expect(detailOf('א. על סף מצטיין')).toBe('חסר: שכיבות סמיכה')
    expect(missingRows.some((row) => row.getCell('T').value === 'אורי לוי')).toBe(true)
    expect(workbook.getWorksheet('הגדרות')?.getCell('B5').value).toEqual(new Date(Date.UTC(1899, 11, 30, 0, 14, 40)))
    expect(workbook.getWorksheet('גלי הזנקה')?.getColumn(5).values).not.toContain('ה. חסרה הזנקה')
  })

  it('lists as מצטיינים a final score of 95 and above, highest first', async () => {
    const scenarios = scoringScenarios()
    const pushUps: Record<string, number> = { 'א. על סף מצטיין': 30, 'ד. זמן קצר מאוד': 36, 'ב. על סף מעבר': 36 }
    const soldiers = scenarios.soldiers.map((soldier) => ({ ...soldier, pushUps: pushUps[soldier.name] ?? null }))
    const sheet = (await readWorkbook({ ...scenarios, soldiers })).getWorksheet('מצטיינים')!
    const names = [10, 11, 12].map((row) => sheet.getCell(`I${row}`).value)
    expect(names).toEqual(['ד. זמן קצר מאוד', 'א. על סף מצטיין', null])
  })

  it('counts registered and finished soldiers in the summary', async () => {
    const sheet = (await readWorkbook()).getWorksheet('סיכום')
    expect(sheet?.getCell('A3').value).toBe('רשומים')
    expect(sheet?.getCell('A4').value).toBe(2)
    expect(sheet?.getCell('B3').value).toBe('עם זמן')
    expect(sheet?.getCell('B4').value).toBe(1)
  })
})

describe('buildExportFileName', () => {
  it('uses the test name and an ISO date', () => {
    expect(buildExportFileName('מחזור/מרץ', new Date(START_TIME))).toBe('מחזור מרץ 2026-12-01.xlsx')
  })
})

function scoringScenarios(): TestData {
  const cases = [
    { name: 'א. על סף מצטיין', gender: 'F', seconds: 880 },
    { name: 'ב. על סף מעבר', gender: 'M', seconds: 975 },
    { name: 'ג. מעבר לסף', gender: 'M', seconds: 976 },
    { name: 'ד. זמן קצר מאוד', gender: 'M', seconds: 100 },
    { name: 'ה. חסרה הזנקה', gender: 'F', seconds: 900, isPraying: true, teamId: 'team-not-started' },
  ] as const
  return {
    ...testData,
    // A team of company א that never started, so its soldier has a finish but no start.
    teams: [...testData.teams, { id: 'team-not-started', testId: 'test', name: '12', company: 'א' }],
    soldiers: [
      ...cases.map(({ name, gender, ...scenario }, index) => ({
        ...testData.soldiers[0],
        id: String(index),
        bib: index + 3,
        name,
        gender,
        isPraying: 'isPraying' in scenario,
        teamId: 'teamId' in scenario ? scenario.teamId : testData.soldiers[0].teamId,
      })),
      testData.soldiers[1],
    ],
    finishes: cases.map(({ seconds }, index) => ({
      ...testData.finishes[0],
      id: String(index),
      bib: index + 3,
      finishedAt: START_TIME + seconds * 1000,
    })),
  }
}
