import type { Cell } from 'exceljs'
import type { Gender } from '../db/schema'
import { secondsToFractionOfDay } from '../lib/timeFormatting'
import type { SoldierReport } from '../scoring/soldierReports'
import { GRADE_LABELS, STATUS_LABELS } from '../scoring/types'
import { DURATION_FORMAT, fillByGrade, fillCell } from './sheetFormatting'

export interface ResultsColumn {
  header: string
  valueOf: (report: SoldierReport) => string | number | null
  numberFormat?: string
  style?: (cell: Cell, report: SoldierReport) => void
}

export const GENDER_LABELS: Record<Gender, string> = { M: 'ז', F: 'נ' }

export const RESULTS_COLUMNS: ResultsColumn[] = [
  { header: 'מספר', valueOf: ({ soldier }) => soldier.bib },
  { header: 'שם', valueOf: ({ soldier }) => soldier.name },
  { header: 'צוות', valueOf: ({ teamName }) => teamName },
  { header: 'פלוגה', valueOf: ({ company }) => company },
  { header: 'מין', valueOf: ({ soldier }) => GENDER_LABELS[soldier.gender] },
  {
    header: 'סוג',
    valueOf: ({ score }) => (score.grade === 'missing' ? null : score.grade === 'walking' ? 'הליכה' : 'ריצה'),
  },
  {
    header: 'זמן',
    valueOf: ({ runSeconds, score }) =>
      runSeconds === null || score.status === 'toReview' ? null : secondsToFractionOfDay(runSeconds),
    numberFormat: DURATION_FORMAT,
  },
  {
    header: 'תוצאה',
    valueOf: ({ score }) => (score.grade === 'missing' ? null : GRADE_LABELS[score.grade]),
    style: (cell, { score }) => {
      if (score.grade !== 'missing') fillByGrade(cell, score.grade)
    },
  },
  {
    header: 'שכיבות סמיכה',
    valueOf: ({ soldier, pushUps }) => (pushUps === 'exempt' ? 'פטור' : (soldier.pushUps ?? null)),
    style: (cell, { pushUps }) => {
      if (pushUps === 'failed') fillCell(cell, 'FFF4A3AB')
    },
  },
  {
    header: 'ציון ריצה',
    valueOf: ({ score }) => score.runScore,
    style: (cell, { score }) => {
      if (score.grade === 'excellent') fillByGrade(cell, score.grade)
    },
  },
  { header: 'ציון שכיבות', valueOf: ({ pushUpsScore }) => pushUpsScore },
  {
    header: 'ציון סופי',
    valueOf: ({ score, finalScore }) =>
      score.grade === 'walking' ? (score.status === 'passed' ? 'עבר הליכה' : 'לא עבר הליכה') : finalScore,
  },
  {
    header: 'סטטוס סופי',
    valueOf: finalStatusLabel,
    style: (cell, { score }) => {
      if (score.status === 'failed') fillCell(cell, 'FFF4A3AB')
      else if (score.status === 'passed' && score.grade === 'walking') fillCell(cell, 'FFFFEB9C')
      else fillCell(cell, 'FFEFEFEF')
    },
  },
]

// The run decides first; a runner who passed it still needs the push-ups (or an exemption).
export function finalStatusLabel({ score, pushUps }: SoldierReport): string {
  if (score.status === 'missingResults') return 'ממתין לזמן'
  if (score.grade !== 'walking' && score.status === 'passed') {
    if (pushUps === 'missing') return 'ממתין לשכיבות'
    if (pushUps === 'failed') return 'לא עבר שכיבות'
  }
  return STATUS_LABELS[score.status]
}

// Passed both parts, failed one, or not decided yet.
export function finalOutcome({ score, pushUps }: SoldierReport): 'passed' | 'failed' | null {
  if (score.status === 'failed' || pushUps === 'failed') return 'failed'
  if (score.status !== 'passed') return null
  if (score.grade === 'walking') return 'passed'
  return pushUps === 'passed' || pushUps === 'exempt' ? 'passed' : null
}

export const LIST_COLUMNS = RESULTS_COLUMNS.filter(({ header }) =>
  ['מספר', 'שם', 'צוות', 'פלוגה', 'זמן'].includes(header),
)
export const ISSUE_COLUMNS: ResultsColumn[] = [
  ...LIST_COLUMNS.slice(0, 4),
  { header: 'מה חסר', valueOf: ({ timingIssue }) => timingIssue },
]
