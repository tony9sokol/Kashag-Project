import { formatSeconds } from '../../lib/timeFormatting'
import type { SoldierReport } from '../../scoring/soldierReports'
import { GRADE_LABELS, STATUS_LABELS } from '../../scoring/types'

export function ResultRow({ report }: { report: SoldierReport }) {
  const { soldier, score, combat } = report
  // A combat soldier's result is the weighted score of five exercises against their track.
  const resultText =
    combat && combat.finalScore !== null
      ? `${combat.finalScore} / סף ${combat.track.thresholdScore}`
      : GRADE_LABELS[score.grade]
  return (
    <tr>
      <td>{soldier.bib ?? ''}</td>
      <td className="name-cell">{soldier.name}</td>
      <td>{report.teamName}</td>
      <td className={`grade-${score.grade}`}>{formatSeconds(report.runSeconds)}</td>
      <td>{score.runScore ?? ''}</td>
      <td className={`grade-${score.grade}`} title={combat?.track.label}>
        {resultText}
      </td>
      <td className={`status-${score.status}`}>{STATUS_LABELS[score.status]}</td>
    </tr>
  )
}
