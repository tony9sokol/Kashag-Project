import { finalOutcome, finalStatusLabel } from '../../export/resultsColumns'
import { formatSeconds } from '../../lib/timeFormatting'
import type { SoldierReport } from '../../scoring/soldierReports'
import { GRADE_LABELS } from '../../scoring/types'

export function ResultRow({ report }: { report: SoldierReport }) {
  const { soldier, score, combat } = report
  // A combat soldier's result is the weighted score of five exercises against their track; a
  // staff soldier's is the final score of the run and push-ups once both are in.
  const resultText =
    combat && combat.finalScore !== null
      ? `${combat.finalScore} / סף ${combat.track.thresholdScore}`
      : !combat && report.finalScore !== null
        ? String(report.finalScore)
        : GRADE_LABELS[score.grade]
  const outcome = finalOutcome(report)
  return (
    <tr>
      <td>{soldier.bib ?? ''}</td>
      <td className="name-cell">{soldier.name}</td>
      <td>{report.teamName}</td>
      <td className={`grade-${score.grade}`}>{formatSeconds(report.runSeconds)}</td>
      <td>{score.runScore ?? ''}</td>
      <td className={report.pushUps === 'failed' ? 'status-failed' : undefined}>{describePushUps(report)}</td>
      <td className={`grade-${score.grade}`} title={combat?.track.label}>
        {resultText}
      </td>
      <td className={`status-${outcome ?? score.status}`}>{finalStatusLabel(report)}</td>
    </tr>
  )
}

// Staff push-ups: the count and its score. Combat soldiers' strength is in the weighted score.
function describePushUps({ combat, soldier, pushUps, pushUpsScore }: SoldierReport): string {
  if (combat) return ''
  if (pushUps === 'exempt') return 'פטור'
  if (pushUps === 'missing') return ''
  return pushUpsScore === null ? String(soldier.pushUps) : `${soldier.pushUps} (${pushUpsScore})`
}
