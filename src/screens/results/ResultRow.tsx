import { StatusTag } from '../../components/StatusTag'
import type { Test } from '../../db/schema'
import { formatSeconds } from '../../lib/timeFormatting'
import type { SoldierReport } from '../../scoring/soldierReports'
import { describeResult } from './resultStatus'
import { findCurrentScore, findScoreTone } from './weightedScore'

const NOTHING = '–'

interface ResultRowProps {
  report: SoldierReport
  test: Test
  onOpen: () => void
}

// The run, the push-ups and the weighted score side by side: what was done on top, its score
// under it.
export function ResultRow({ report, test, onOpen }: ResultRowProps) {
  const { soldier, score, combat, pushUps } = report
  const result = describeResult(report)
  const current = findCurrentScore(report)
  const tone = current === null ? 'none' : findScoreTone(current, report, test)
  return (
    <button type="button" className="row result-row" aria-label={`פרטים על ${soldier.name}`} onClick={onOpen}>
      <span className="row-text">
        <span className="row-title">{soldier.name}</span>
        {/* What a combat soldier still misses can be a long list; all of it is in the window. */}
        <StatusTag tone={result.tone} label={combat && result.tone === 'wait' ? 'ממתין לתרגילים' : result.label} />
        <span className="detail-text">{describeNumber(report)}</span>
      </span>
      <span className="result-part">
        <b>{formatSeconds(report.runSeconds) || NOTHING}</b>
        <small>{score.runScore}</small>
      </span>
      <span className={`result-part ${pushUps === 'failed' && !combat ? 'is-fail' : ''}`.trim()}>
        <b>{combat ? NOTHING : pushUps === 'exempt' ? 'פטור' : (soldier.pushUps ?? NOTHING)}</b>
        <small>{combat ? null : report.pushUpsScore}</small>
      </span>
      <span className={`weighted-score is-${tone}`}>
        <b>{current ?? NOTHING}</b>
        {combat && <small>סף {combat.track.thresholdScore}</small>}
      </span>
    </button>
  )
}

function describeNumber({ soldier, score }: SoldierReport): string {
  if (score.grade === 'pushUpsOnly') return 'כ״מ 2, לפי שכיבות'
  const number = soldier.bib === null ? 'בלי מספר' : `מספר ${soldier.bib}`
  return score.grade === 'walking' ? `${number} · הליכה` : number
}
