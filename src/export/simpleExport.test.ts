import ExcelJS from 'exceljs'
import { describe, expect, it } from 'vitest'
import type { Soldier, TestData } from '../db/schema'
import { fillSimpleWorkbook, listTimedReports } from './simpleExport'

const START_TIME = 1_000_000

function soldier(id: string, teamId: string, bib: number | null, name: string): Soldier {
  return {
    id,
    testId: 'test',
    bib,
    name,
    teamId,
    gender: 'M',
    isPraying: false,
    limitedFitnessLevel: null,
    updatedAt: 0,
  }
}

// דנה runs 11:40 with company א, אורי 10:50 with company ב, and בני has no number.
function buildTestData(): TestData {
  return {
    test: {
      id: 'test',
      name: 'כש"ג אמצע',
      kind: 'alon',
      status: 'open',
      createdAt: 0,
      timerDeviceId: null,
      timerEndedAt: null,
    },
    teams: [
      { id: 'team-1', testId: 'test', name: '11', company: 'א' },
      { id: 'team-2', testId: 'test', name: '21', company: 'ב' },
    ],
    soldiers: [
      soldier('first', 'team-1', 1, 'דנה כהן'),
      soldier('second', 'team-2', 2, 'אורי לוי'),
      soldier('third', 'team-2', null, 'בני'),
    ],
    waves: [
      {
        id: 'wave-1',
        testId: 'test',
        waveNumber: 1,
        label: 'א',
        teamIds: ['team-1'],
        markGroups: [],
        startedAt: START_TIME,
        cancelledAt: null,
      },
      {
        id: 'wave-2',
        testId: 'test',
        waveNumber: 2,
        label: 'ב',
        teamIds: ['team-2'],
        markGroups: [],
        startedAt: START_TIME + 60_000,
        cancelledAt: null,
      },
    ],
    finishes: [
      { id: 'finish-1', testId: 'test', bib: 1, finishedAt: START_TIME + 700_000, deviceId: 'device', deletedAt: null },
      {
        id: 'finish-2',
        testId: 'test',
        bib: 2,
        finishedAt: START_TIME + 60_000 + 650_000,
        deviceId: 'device',
        deletedAt: null,
      },
    ],
  }
}

function workbookOf(testData: TestData): ExcelJS.Worksheet {
  const workbook = new ExcelJS.Workbook()
  fillSimpleWorkbook(workbook, testData, new Date(2026, 11, 3))
  return workbook.getWorksheet('זמנים')!
}

describe('simple export', () => {
  it('lists only soldiers with a time, fastest first', () => {
    const timed = listTimedReports(buildTestData())
    expect(timed.map((report) => [report.soldier.name, report.runSeconds])).toEqual([
      ['אורי לוי', 650],
      ['דנה כהן', 700],
    ])
  })

  it('writes a title, the headings and one row per timed soldier', () => {
    const testData = buildTestData()
    const sheet = workbookOf(testData)
    const timed = listTimedReports(testData)
    expect(sheet.getCell('A1').value).toBe('כש"ג אמצע')
    expect(sheet.getCell('A2').value).toBe('תאריך 03.12.2026 · 2 עם זמן')
    expect(sheet.getRow(4).values).toEqual([undefined, 'שם מלא', 'צוות', 'פלוגה', 'זמן'])
    expect(sheet.getRow(5).values).toEqual([undefined, 'אורי לוי', '21', 'ב', expect.closeTo(650 / 86_400)])
    expect(sheet.getRow(6).values).toEqual([undefined, 'דנה כהן', '11', 'א', expect.closeTo(700 / 86_400)])
    expect(sheet.getCell('D5').numFmt).toBe('hh:mm:ss')
    expect(sheet.rowCount).toBe(4 + timed.length)
    expect(timed).toHaveLength(2)
    expect(sheet.views[0]).toMatchObject({ rightToLeft: true, state: 'frozen', ySplit: 4 })
  })

  it('adds battalion and role columns only when someone has them', () => {
    const testData = buildTestData()
    testData.soldiers[0] = { ...testData.soldiers[0], battalion: 'דקל', roleType: 'חי"ר' }
    const sheet = workbookOf(testData)
    expect(sheet.getRow(4).values).toEqual([undefined, 'שם מלא', 'צוות', 'פלוגה', 'גדוד', 'סוג תפקיד', 'זמן'])
    expect(sheet.getRow(5).values).toEqual([undefined, 'אורי לוי', '21', 'ב', '', '', expect.closeTo(650 / 86_400)])
    expect(sheet.getRow(6).values).toEqual([
      undefined,
      'דנה כהן',
      '11',
      'א',
      'דקל',
      'חי"ר',
      expect.closeTo(700 / 86_400),
    ])
    expect(sheet.getCell('F5').numFmt).toBe('hh:mm:ss')
  })

  it('adds a notes column after the time only when someone has notes', () => {
    const testData = buildTestData()
    testData.soldiers[1] = { ...testData.soldiers[1], notes: 'פקטור 3' }
    const sheet = workbookOf(testData)
    expect(sheet.getRow(4).values).toEqual([undefined, 'שם מלא', 'צוות', 'פלוגה', 'זמן', 'הערות'])
    expect(sheet.getCell('E5').value).toBe('פקטור 3')
    expect(sheet.getCell('D5').numFmt).toBe('hh:mm:ss')
  })

  it('still makes a tidy file before anyone has a time', () => {
    const testData = { ...buildTestData(), finishes: [] }
    const sheet = workbookOf(testData)
    expect(sheet.getCell('A2').value).toBe('תאריך 03.12.2026 · 0 עם זמן')
    expect(sheet.rowCount).toBe(4)
  })
})
