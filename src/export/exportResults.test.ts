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
      track: null,
      mark: null,
      updatedAt: 0,
    },
    {
      id: 'second',
      testId: 'test',
      bib: 2,
      name: 'אורי לוי',
      teamId: 'team-2',
      gender: 'M',
      track: null,
      mark: null,
      updatedAt: 0,
    },
  ],
  stationResults: [
    {
      id: 'first:pushups',
      testId: 'test',
      soldierId: 'first',
      station: 'pushups',
      value: 50,
      updatedBy: 'device',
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

async function readWorkbook(): Promise<ExcelJS.Workbook> {
  const file = await buildResultsFile(testData, new Date(START_TIME))
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(await file.arrayBuffer())
  return workbook
}

describe('buildResultsFile', () => {
  it('has summary, results, one sheet per company and raw times', async () => {
    const workbook = await readWorkbook()
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual(['סיכום', 'תוצאות', 'א', 'ב', 'זמנים גולמיים'])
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
    const runCell = firstRow.getCell(headers.indexOf('זמן ריצה') + 1)
    const statusCell = firstRow.getCell(headers.indexOf('סטטוס') + 1)
    expect(firstRow.getCell(2).value).toBe('דנה כהן')
    expect(runCell.value).toEqual(new Date(Date.UTC(1899, 11, 30, 0, 12, 5)))
    expect(runCell.numFmt).toBe('[mm]:ss')
    expect(firstRow.getCell(headers.indexOf('שכיבות סמיכה') + 1).value).toBe(50)
    expect(statusCell.fill).toMatchObject({ type: 'pattern', pattern: 'solid' })
  })

  it('counts registered and finished soldiers in the summary', async () => {
    const sheet = (await readWorkbook()).getWorksheet('סיכום')
    const valuesByLabel = new Map<string, unknown>()
    sheet?.eachRow((row) => valuesByLabel.set(String(row.getCell(1).value), row.getCell(2).value))
    expect(valuesByLabel.get('רשומים')).toBe(2)
    expect(valuesByLabel.get('סיימו ריצה')).toBe(1)
  })
})

describe('buildExportFileName', () => {
  it('uses the test name and an ISO date', () => {
    expect(buildExportFileName('מחזור/מרץ', new Date(START_TIME))).toBe('מחזור מרץ 2026-12-01.xlsx')
  })
})
