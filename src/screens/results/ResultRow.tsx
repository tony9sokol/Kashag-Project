import { StatusTag } from '../../components/StatusTag'
import { formatSeconds } from '../../lib/timeFormatting'
import type { SoldierReport } from '../../scoring/soldierReports'
import { describeResult } from './resultStatus'

export function ResultRow({ report, onOpen }: { report: SoldierReport; onOpen: () => void }) {
  const { soldier, score, combat } = report
  const result = describeResult(report)
  // A combat soldier's result is the weighted score of five exercises against their track.
  const combatPart =
    combat && combat.finalScore !== null ? ` · סופי ${combat.finalScore}, סף ${combat.track.thresholdScore}` : ''
  return (
    <button type="button" className="row result-row" aria-label={`פרטים על ${soldier.name}`} onClick={onOpen}>
      <span className="row-text">
        <span className="row-title">{soldier.name}</span>
        <span className="detail-text">
          {describeNumber(report)}
          {combatPart}
        </span>
      </span>
      <span className="result-time number">{report.runSeconds === null ? '–' : formatSeconds(report.runSeconds)}</span>
      <span className="result-score number">{score.runScore ?? '–'}</span>
      <StatusTag tone={result.tone} label={result.label} />
    </button>
  )
}

function describeNumber({ soldier, score }: SoldierReport): string {
  if (score.grade === 'pushUpsOnly') return 'כ״מ 2, לפי שכיבות'
  return soldier.bib === null ? 'בלי מספר' : `מספר ${soldier.bib}`
}
