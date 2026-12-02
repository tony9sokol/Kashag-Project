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
    minRunSeconds: 480,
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
      'סיכום',
      'צוותים',
      'רשימות',
      'תוצאות',
      'שמות',
      'שכיבות סמיכה',
      'זמנים',
      'איכון',
      'הגדרות',
      'טבלאות הישג',
      'א',
      'ב',
      'מצטיינים',
      'נכשלים',
      'חסרי תוצאה',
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
    const companySheets = workbook.worksheets.slice(10, 14)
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
    expect(runCell.numFmt).toBe('[mm]:ss')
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

  it('uses effective thresholds and separates missing times from review and failure in company blocks', async () => {
    const workbook = await readWorkbook(scoringScenarios())
    const company = workbook.getWorksheet('א')!
    expect(company.views[0]).toMatchObject({ rightToLeft: true, ySplit: 2 })
    expect(company.properties.tabColor?.argb).toBeTruthy()
    expect(company.views[0].showGridLines).toBe(false)
    expect(company.getCell('L2').value).toBe('ציון סופי')
    expect(company.getCell('B2').value).toBe('שם')
    expect(company.getCell('E4').value).toBe('ז')
    expect(workbook.getWorksheet('שמות')?.getCell('D1').value).toBe('מין (ז/נ)')
    expect(workbook.getWorksheet('איכון')?.getCell('C1').value).toBe('מין (ז/נ)')
    expect(workbook.getWorksheet('הגדרות')?.getCell('A4').value).toBe('ז')
    expect(company.getCell('B3').alignment).toMatchObject({ horizontal: 'right' })
    expect(company.getCell('H3').alignment).toMatchObject({ horizontal: 'center' })
    expect(company.getCell('A1').fill).toMatchObject({ fgColor: { argb: 'FF1B4331' } })
    expect((company.getRow(2).values as string[]).slice(1)).toEqual([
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
      'ציון סופי',
      'סטטוס סופי',
    ])
    expect(company.getColumn(8).values.slice(3)).toEqual(['V', 'V', 'X'])
    expect(company.getColumn(13).values.slice(3)).toEqual([
      'ממתין לשכיבות',
      'ממתין לשכיבות',
      'נכשל',
      'לבדיקה',
      'לבדיקה',
    ])
    const color = (cell: string) => company.getCell(cell).fill
    expect(color('J3')).toMatchObject({ fgColor: { argb: 'FFFFD966' } })
    expect(color('H3')).toMatchObject({ fgColor: { argb: 'FFFFEB9C' } })
    expect(color('H5')).toMatchObject({ fgColor: { argb: 'FFF4A3AB' } })
    expect(color('E3')).toMatchObject({ fgColor: { argb: 'FFF4C2D7' } })
    expect(color('E4')).toMatchObject({ fgColor: { argb: 'FFB8DAF4' } })
    expect(color('C3')).toEqual(color('C4'))
    expect(color('B3')).not.toEqual(color('B4'))
    expect(workbook.getWorksheet('מצטיינים')?.getColumn(2).values.slice(3)).toEqual(['א. על סף מצטיין'])
    expect(workbook.getWorksheet('נכשלים')?.getColumn(2).values.slice(3)).toEqual(['ג. מעבר לסף'])
    const missing = workbook.getWorksheet('חסרי תוצאה')!
    expect(missing.getColumn(2).values.slice(3)).toEqual(['ד. זמן קצר', 'ה. חסרה הזנקה'])
    expect(missing.getCell('H3').value).toBe('אורי לוי')
    expect(workbook.getWorksheet('הגדרות')?.getCell('B5').value).toEqual(new Date(Date.UTC(1899, 11, 30, 0, 14, 40)))
    expect(workbook.getWorksheet('גלי הזנקה')?.getColumn(5).values).not.toContain('ה. חסרה הזנקה')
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
    { name: 'ב. על סף מעבר', gender: 'M', seconds: 1030 },
    { name: 'ג. מעבר לסף', gender: 'M', seconds: 1031 },
    { name: 'ד. זמן קצר', gender: 'M', seconds: 100 },
    { name: 'ה. חסרה הזנקה', gender: 'F', seconds: 900, isPraying: true },
  ] as const
  return {
    ...testData,
    soldiers: [
      ...cases.map(({ name, gender, ...scenario }, index) => ({
        ...testData.soldiers[0],
        id: String(index),
        bib: index + 3,
        name,
        gender,
        isPraying: 'isPraying' in scenario,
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
