import type { Cell } from 'exceljs'
import type { EnteredStation, Gender, TestKind } from '../db/schema'
import { secondsToFractionOfDay } from '../lib/timeFormatting'
import type { SoldierReport } from '../scoring/soldierReports'
import { ENTERED_STATIONS_BY_KIND, GRADE_LABELS, STATION_LABELS, STATUS_LABELS, type Station } from '../scoring/types'
import { DURATION_FORMAT, fillByGrade, fillByStatus } from './sheetFormatting'

type CellValue = string | number | null

export interface ResultsColumn {
  header: string
  valueOf: (report: SoldierReport) => CellValue
  numberFormat?: string
  style?: (cell: Cell, report: SoldierReport) => void
}

const GENDER_LABELS: Record<Gender, string> = { M: 'בן', F: 'בת' }

export function buildResultsColumns(kind: TestKind): ResultsColumn[] {
  const enteredStations = ENTERED_STATIONS_BY_KIND[kind]
  return [
    ...buildIdentityColumns(kind),
    { header: 'זמן ריצה', valueOf: (report) => toDuration(report.runSeconds), numberFormat: DURATION_FORMAT },
    ...enteredStations.map((station) => buildValueColumn(station)),
    ...(['run', ...enteredStations] as Station[]).map((station) => buildGradeColumn(station)),
    ...buildOutcomeColumns(kind),
  ]
}

function buildIdentityColumns(kind: TestKind): ResultsColumn[] {
  const columns: ResultsColumn[] = [
    { header: 'מספר', valueOf: (report) => report.soldier.bib },
    { header: 'שם', valueOf: (report) => report.soldier.name },
    { header: 'צוות', valueOf: (report) => report.teamName },
    { header: 'פלוגה', valueOf: (report) => report.company },
    { header: 'מין', valueOf: (report) => GENDER_LABELS[report.soldier.gender] },
  ]
  return kind === 'tracks' ? [...columns, { header: 'מסלול', valueOf: (report) => report.soldier.track }] : columns
}

function buildValueColumn(station: EnteredStation): ResultsColumn {
  return { header: STATION_LABELS[station], valueOf: (report) => report.results[station] ?? null }
}

function buildGradeColumn(station: Station): ResultsColumn {
  return {
    header: `תוצאת ${STATION_LABELS[station]}`,
    valueOf: (report) => GRADE_LABELS[report.score.grades[station] ?? 'missing'],
    style: (cell, report) => fillByGrade(cell, report.score.grades[station] ?? 'missing'),
  }
}

function buildOutcomeColumns(kind: TestKind): ResultsColumn[] {
  const statusColumn: ResultsColumn = {
    header: 'סטטוס',
    valueOf: (report) => STATUS_LABELS[report.score.status],
    style: (cell, report) => fillByStatus(cell, report.score.status),
  }
  const excellentColumn: ResultsColumn = { header: 'מספר מצטיינים', valueOf: (report) => report.score.excellentCount }
  if (kind === 'tracks') return [statusColumn, excellentColumn]
  return [{ header: 'ציון סופי', valueOf: (report) => report.score.finalScore }, statusColumn, excellentColumn]
}

function toDuration(totalSeconds: number | null): number | null {
  return totalSeconds === null ? null : secondsToFractionOfDay(totalSeconds)
}
