import { formatSeconds } from '../../lib/timeFormatting'
import type { SoldierReport } from '../../scoring/soldierReports'
import { GRADE_LABELS, STATUS_LABELS } from '../../scoring/types'

export function ResultRow({ report }: { report: SoldierReport }) {
  const { soldier, score } = report
  return (
    <tr>
      <td>{soldier.bib ?? ''}</td>
      <td className="name-cell">{soldier.name}</td>
      <td>{report.teamName}</td>
      <td className={`grade-${score.grade}`}>{formatSeconds(report.runSeconds)}</td>
      <td>{score.runScore ?? ''}</td>
      <td className={`grade-${score.grade}`}>{GRADE_LABELS[score.grade]}</td>
      <td className={`status-${score.status}`}>{STATUS_LABELS[score.status]}</td>
    </tr>
  )
}
