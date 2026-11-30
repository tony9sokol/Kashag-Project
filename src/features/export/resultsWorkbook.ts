import type { CellObject, SheetData } from 'write-excel-file/browser'
import { formatDayMonthYear, toFractionOfDay, toTimeOfDayFraction } from '../../shared/timeFormatting'
import type { Measurement } from '../measurement/measurement'
import { getFirstStartTime, getGroupStartsInOrder } from '../measurement/measurementSelectors'

const DURATION_FORMAT = '[h]:mm:ss'
const TIME_OF_DAY_FORMAT = 'hh:mm:ss'
const FILE_NAME_PREFIX = 'תוצאות ריצה'

export interface ResultsSheet {
  name: string
  rows: SheetData
  columnWidths: number[]
}

export function buildResultsSheets(measurement: Measurement): ResultsSheet[] {
  const firstStartTime = getFirstStartTime(measurement) ?? 0
  return [buildFinishesSheet(measurement, firstStartTime), buildStartsSheet(measurement, firstStartTime)]
}

export function buildExportFileName(measurement: Measurement, exportTime: number): string {
  const referenceTime = getFirstStartTime(measurement) ?? exportTime
  return `${FILE_NAME_PREFIX} ${formatDayMonthYear(new Date(referenceTime))}.xlsx`
}

function buildFinishesSheet(measurement: Measurement, firstStartTime: number): ResultsSheet {
  const headerRow = buildHeaderRow(['מספר', 'זמן מההזנקה הראשונה', 'שעת סיום'])
  const finishRows = measurement.finishTimes.map((finishTime, index) => [
    numberCell(index + 1),
    durationCell(finishTime - firstStartTime),
    timeOfDayCell(finishTime),
  ])
  return { name: 'סיומים', rows: [headerRow, ...finishRows], columnWidths: [8, 22, 12] }
}

function buildStartsSheet(measurement: Measurement, firstStartTime: number): ResultsSheet {
  const headerRow = buildHeaderRow(['קבוצה', 'הפרש מההזנקה הראשונה', 'שעת הזנקה'])
  const startRows = getGroupStartsInOrder(measurement).map(([groupName, startTime]) => [
    textCell(groupName),
    durationCell(startTime - firstStartTime),
    timeOfDayCell(startTime),
  ])
  return { name: 'הזנקות', rows: [headerRow, ...startRows], columnWidths: [20, 22, 12] }
}

function buildHeaderRow(titles: string[]): CellObject[] {
  return titles.map((title) => ({ value: title, type: String, fontWeight: 'bold' }))
}

function textCell(value: string): CellObject {
  return { value, type: String }
}

function numberCell(value: number): CellObject {
  return { value, type: Number }
}

function durationCell(elapsedMilliseconds: number): CellObject {
  return { value: toFractionOfDay(elapsedMilliseconds), type: Number, format: DURATION_FORMAT }
}

function timeOfDayCell(timestamp: number): CellObject {
  return { value: toTimeOfDayFraction(timestamp), type: Number, format: TIME_OF_DAY_FORMAT }
}
