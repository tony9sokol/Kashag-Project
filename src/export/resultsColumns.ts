import { isExcellentFinal } from '../scoring/pushUps'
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
    valueOf: ({ score, soldier }) => {
      const level = soldier.limitedFitnessLevel
      const isLimited = level === 1 || level === 2
      if (level === 3) return 'כ"מ 3'
      if (score.grade === 'missing') return null
      if (score.grade === 'walking') return 'הליכה'
      if (score.grade === 'pushUpsOnly') return isLimited ? `כ"מ ${level}` : 'כוח'
      if (score.grade === 'exempt') return isLimited ? `כ"מ ${level}+0` : 'פטור'
      return soldier.limitedFitnessLevel === 0 ? 'כ"מ 0' : 'ריצה'
    },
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
      score.grade === 'walking' && score.status === 'failed' ? 'לא עבר הליכה' : finalScore,
    style: (cell, report) => {
      if (isExcellentReport(report)) fillByGrade(cell, 'excellent')
    },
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
  if (score.status === 'passed') {
    if (pushUps === 'missing') return 'ממתין לשכיבות'
    if (pushUps === 'failed') return 'לא עבר שכיבות'
  }
  return STATUS_LABELS[score.status]
}

// Passed both parts, failed one, or not decided yet.
// Excellent: a final score of 95 and up, never for כ"מ, and never for one who failed a part
// (a failed run with a high weighted score is still a fail).
export function isExcellentReport(report: SoldierReport): boolean {
  return isExcellentFinal(report.finalScore, report.soldier) && finalOutcome(report) !== 'failed'
}

export function finalOutcome({ score, pushUps, combat }: SoldierReport): 'passed' | 'failed' | null {
  if (combat && score.status !== 'toReview' && score.status !== 'missingResults') return combat.outcome
  if (score.status === 'failed' || pushUps === 'failed') return 'failed'
  if (score.status !== 'passed') return null
  return pushUps === 'passed' || pushUps === 'exempt' ? 'passed' : null
}

export const LIST_COLUMNS = RESULTS_COLUMNS.filter(({ header }) =>
  ['מספר', 'שם', 'צוות', 'פלוגה', 'זמן'].includes(header),
)
export function issueColumns(hasRunBegun: boolean): ResultsColumn[] {
  return [...LIST_COLUMNS.slice(0, 4), { header: 'מה חסר', valueOf: (report) => describeMissing(report, hasRunBegun) }]
}

// What a soldier still lacks for a final result. Before anyone has run (strength first),
// a soldier without a finish number just has the run to come; once the run has begun, a
// timing problem is shown as it is.
export function describeMissing(report: SoldierReport, hasRunBegun: boolean): string {
  const level = report.soldier.limitedFitnessLevel
  // The כ"מ level first, so the list says at a glance who walks and who does not run.
  const mark = level === null || level === undefined ? '' : `כ"מ ${level} · `
  return mark + describeMissingPart(report, hasRunBegun)
}

function describeMissingPart(report: SoldierReport, hasRunBegun: boolean): string {
  const { score, combat, pushUps, timingIssue, soldier } = report
  const isWalker = soldier.limitedFitnessLevel === 1
  const noBib = soldier.bib === null || soldier.bib === undefined
  if (hasRunBegun && timingIssue && !(noBib && isWalker)) return timingIssue
  if (score.status === 'toReview') return finalStatusLabel(report)
  const parts = [
    ...(report.runSeconds === null && score.grade !== 'pushUpsOnly' && score.grade !== 'exempt'
      ? [isWalker ? 'הליכה' : 'ריצה']
      : []),
    ...(combat
      ? combat.missing.filter((event) => event !== 'run').map((event) => combatEventLabel(event, combat.track))
      : pushUps === 'missing'
        ? ['שכיבות סמיכה']
        : []),
  ]
  return parts.length > 0 ? `חסר: ${parts.join(', ')}` : finalStatusLabel(report)
}

// Who goes on the lists, by the final result (run and strength together), not by the run
// alone: one who failed the push-ups is on the failed list even before running, and the
// missing list says what is still to come.
export function listsOf(reports: SoldierReport[]) {
  const excellent = reports
    .filter(isExcellentReport)
    .sort(
      (first, second) =>
        second.finalScore! - first.finalScore! || (first.runSeconds ?? Infinity) - (second.runSeconds ?? Infinity),
    )
  const failed = reports
    .filter((report) => finalOutcome(report) === 'failed')
    .sort((first, second) => (second.runSeconds ?? -1) - (first.runSeconds ?? -1))
  const missing = reports.filter((report) => finalOutcome(report) === null && report.score.status !== 'exempt')
  return { excellent, failed, missing }
}
