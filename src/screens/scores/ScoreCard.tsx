import { finalStatusLabel } from '../../export/resultsColumns'
import { formatSeconds } from '../../lib/timeFormatting'
import { currentScore, type SoldierReport } from '../../scoring/soldierReports'

// One person's result, all of it visible on a phone without scrolling sideways.
export function ScoreCard({ report }: { report: SoldierReport }) {
  const { soldier, score, combat, pushUps, pushUpsScore } = report
  const final = currentScore(report)
  const parts = [
    { label: 'זמן ריצה', value: report.runSeconds === null ? null : formatSeconds(report.runSeconds) },
    { label: 'ציון ריצה', value: score.runScore },
    ...(combat
      ? []
      : [
          { label: 'שכיבות', value: pushUps === 'exempt' ? 'פטור' : (soldier.pushUps ?? null) },
          { label: 'ציון שכיבות', value: pushUpsScore },
        ]),
    { label: 'משוקלל', value: final },
  ]
  return (
    <li className="card">
      <b>{soldier.name}</b>
      <p className="hint-text">
        פלוגה {report.company} · צוות {report.teamName}
      </p>
      <dl className="score-parts">
        {parts.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value ?? '–'}</dd>
          </div>
        ))}
      </dl>
      <b>{finalStatusLabel(report)}</b>
    </li>
  )
}
