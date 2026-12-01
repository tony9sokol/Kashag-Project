import type { Cell } from 'exceljs'
import type { Gender } from '../db/schema'
import { secondsToFractionOfDay } from '../lib/timeFormatting'
import type { SoldierReport } from '../scoring/soldierReports'
import { GRADE_LABELS, STATUS_LABELS } from '../scoring/types'
import { DURATION_FORMAT, fillByGrade, fillByStatus } from './sheetFormatting'

type CellValue = string | number | null

export interface ResultsColumn {
  header: string
  valueOf: (report: SoldierReport) => CellValue
  numberFormat?: string
  style?: (cell: Cell, report: SoldierReport) => void
}

const GENDER_LABELS: Record<Gender, string> = { M: 'בן', F: 'בת' }

export const RESULTS_COLUMNS: ResultsColumn[] = [
  { header: 'מספר', valueOf: (report) => report.soldier.bib },
  { header: 'שם', valueOf: (report) => report.soldier.name },
  { header: 'צוות', valueOf: (report) => report.teamName },
  { header: 'פלוגה', valueOf: (report) => report.company },
  { header: 'מין', valueOf: (report) => GENDER_LABELS[report.soldier.gender] },
  {
    header: 'זמן ריצה',
    valueOf: (report) => toDuration(report.runSeconds),
    numberFormat: DURATION_FORMAT,
    style: (cell, report) => fillByGrade(cell, report.score.grade),
  },
  { header: 'ציון', valueOf: (report) => report.score.runScore },
  {
    header: 'תוצאה',
    valueOf: (report) => GRADE_LABELS[report.score.grade],
    style: (cell, report) => fillByGrade(cell, report.score.grade),
  },
  {
    header: 'סטטוס',
    valueOf: (report) => STATUS_LABELS[report.score.status],
    style: (cell, report) => fillByStatus(cell, report.score.status),
  },
]

function toDuration(totalSeconds: number | null): number | null {
  return totalSeconds === null ? null : secondsToFractionOfDay(totalSeconds)
}
