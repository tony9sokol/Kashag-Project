import type { Workbook, Worksheet } from 'exceljs'
import type { Team, TestData } from '../db/schema'
import { getActiveWaves, getFirstStartTime, getLiveFinishes } from '../db/timerSelectors'
import { toFractionOfDay, toTimeOfDayFraction } from '../lib/timeFormatting'
import { CLOCK_FORMAT, DURATION_FORMAT, fitColumnWidths, applyPrintSetup, styleHeadingRow } from './sheetFormatting'

export function addRawTimesSheet(workbook: Workbook, testData: TestData, name: string): void {
  const sheet = workbook.addWorksheet(name, { views: [{ rightToLeft: true }] })
  addWaveRows(sheet, testData)
  sheet.addRow([])
  addFinishRows(sheet, testData)
  fitColumnWidths(sheet)
  applyPrintSetup(sheet)
}

function addWaveRows(sheet: Worksheet, testData: TestData): void {
  const header = sheet.addRow(['הזנקה', 'תווית', 'צוותים וסימונים', 'שעת הזנקה'])
  styleHeadingRow(sheet, header.number)
  for (const wave of getActiveWaves(testData.waves)) {
    const row = sheet.addRow([
      wave.waveNumber,
      wave.label,
      describeWaveGroups(testData.teams, wave.teamIds, wave.markGroups),
      toTimeOfDayFraction(wave.startedAt),
    ])
    row.getCell(4).numFmt = CLOCK_FORMAT
  }
}

function addFinishRows(sheet: Worksheet, testData: TestData): void {
  const firstStartTime = getFirstStartTime(testData.waves)
  const header = sheet.addRow(['מספר', 'שעת סיום', 'זמן מההזנקה הראשונה'])
  styleHeadingRow(sheet, header.number)
  for (const finish of getLiveFinishes(testData.finishes)) {
    const row = sheet.addRow([
      finish.bib,
      toTimeOfDayFraction(finish.finishedAt),
      firstStartTime === null || finish.finishedAt < firstStartTime
        ? null
        : toFractionOfDay(finish.finishedAt - firstStartTime),
    ])
    row.getCell(2).numFmt = CLOCK_FORMAT
    row.getCell(3).numFmt = DURATION_FORMAT
  }
}

function describeWaveGroups(teams: Team[], teamIds: string[], markGroups: string[]): string {
  const teamNames = teams.filter((team) => teamIds.includes(team.id)).map((team) => team.name)
  return [...teamNames, ...markGroups].join(', ')
}
