import { StatusTag } from '../../components/StatusTag'
import type { Test } from '../../db/schema'
import { formatSeconds } from '../../lib/timeFormatting'
import { currentScore, type SoldierReport } from '../../scoring/soldierReports'
import { describeResult } from '../results/resultStatus'
import { findScoreTone } from '../results/weightedScore'

const NOTHING = '–'

// One person's result, all of it visible on a phone without scrolling sideways.
export function ScoreCard({ report, test }: { report: SoldierReport; test: Test }) {
  const { soldier, score, combat, pushUps, pushUpsScore } = report
  const result = describeResult(report)
  const final = currentScore(report)
  const tone = final === null ? 'none' : findScoreTone(final, report, test)
  const parts = [
    { label: 'זמן ריצה', value: report.runSeconds === null ? null : formatSeconds(report.runSeconds) },
    { label: 'ציון ריצה', value: score.runScore },
    ...(combat
      ? []
      : [
          { label: 'שכיבות', value: pushUps === 'exempt' ? 'פטור' : (soldier.pushUps ?? null) },
          { label: 'ציון שכיבות', value: pushUpsScore },
        ]),
  ]
  return (
    <li className="card score-card">
      <div className="score-card-heading">
        <div className="row-text">
          <b className="row-title">{soldier.name}</b>
          <span className="hint-text">
            פלוגה {report.company} · צוות {report.teamName}
          </span>
          <StatusTag tone={result.tone} label={result.label} />
        </div>
        <span className={`weighted-score is-${tone}`}>
          <b>{final ?? NOTHING}</b>
          <small>משוקלל</small>
        </span>
      </div>
      <dl className="score-parts">
        {parts.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value ?? NOTHING}</dd>
          </div>
        ))}
      </dl>
    </li>
  )
}
