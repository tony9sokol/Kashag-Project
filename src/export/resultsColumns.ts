import type { Cell } from 'exceljs'
import type { Gender } from '../db/schema'
import { secondsToFractionOfDay } from '../lib/timeFormatting'
import type { SoldierReport } from '../scoring/soldierReports'
import { combatEventLabel } from '../scoring/combat/scoreCombat'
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
    valueOf: ({ score }) =>
      score.grade === 'missing'
        ? null
        : score.grade === 'walking'
          ? 'הליכה'
          : score.grade === 'pushUpsOnly'
            ? 'כ"מ 2'
            : 'ריצה',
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
    valueOf: ({ soldier, pushUps, combat }) =>
      combat ? null : pushUps === 'exempt' ? 'פטור' : (soldier.pushUps ?? null),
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
  { header: 'ציון שכיבות', valueOf: ({ pushUpsScore, combat }) => (combat ? null : pushUpsScore) },
  // Combat soldiers (by role or battalion): their track and the other four exercises.
  {
    header: 'מסלול',
    valueOf: ({ combat }) => (combat ? `${combat.track.label} (כש"ג ${combat.track.level})` : null),
  },
  {
    header: '2×150',
    valueOf: ({ soldier, combat }) =>
      combat && typeof soldier.sprintSeconds === 'number' ? secondsToFractionOfDay(soldier.sprintSeconds) : null,
    numberFormat: DURATION_FORMAT,
  },
  { header: 'ציון 2×150', valueOf: ({ combat }) => combat?.scores.sprint ?? null },
  { header: 'מתח', valueOf: ({ soldier, combat }) => (combat ? (soldier.pullUps ?? null) : null) },
  { header: 'ציון מתח', valueOf: ({ combat }) => combat?.scores.pullUps ?? null },
  { header: 'מקבילים / חזה', valueOf: ({ soldier, combat }) => (combat ? (soldier.pressReps ?? null) : null) },
  {
    header: 'ציון מקבילים / חזה',
    valueOf: ({ combat }) =>
      combat?.scores.press == null ? null : `${combat.scores.press} (${combatEventLabel('press', combat.track)})`,
  },
  { header: 'טראפ בר', valueOf: ({ soldier, combat }) => (combat ? (soldier.trapBarReps ?? null) : null) },
  { header: 'ציון טראפ בר', valueOf: ({ combat }) => combat?.scores.trapBar ?? null },
  { header: 'ציון סף', valueOf: ({ combat }) => combat?.track.thresholdScore ?? null },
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
// A combat soldier passes when the weighted score of all five exercises reaches the threshold.
export function finalStatusLabel({ score, pushUps, combat }: SoldierReport): string {
  if (score.status === 'missingResults') return 'ממתין לזמן'
  if (score.grade === 'pushUpsOnly' && score.status === 'pending') return 'ממתין לשכיבות'
  if (combat && score.status !== 'toReview') {
    if (combat.outcome === null)
      return `ממתין ל${combat.missing.map((event) => combatEventLabel(event, combat.track)).join(', ')}`
    return combat.outcome === 'passed' ? 'עבר' : `לא עבר (סף ${combat.track.thresholdScore})`
  }
  if (score.grade !== 'walking' && score.status === 'passed') {
    if (pushUps === 'missing') return 'ממתין לשכיבות'
    if (pushUps === 'failed') return 'לא עבר שכיבות'
  }
  return STATUS_LABELS[score.status]
}

// Passed both parts, failed one, or not decided yet.
export function finalOutcome({ score, pushUps, combat }: SoldierReport): 'passed' | 'failed' | null {
  if (combat && score.status !== 'toReview' && score.status !== 'missingResults') return combat.outcome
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
