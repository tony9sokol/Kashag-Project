import { finalOutcome, finalStatusLabel } from '../../export/resultsColumns'
import { testStageOf } from '../../scoring/combat/scoreCombat'
import { formatSeconds } from '../../lib/timeFormatting'
import { OPENING_PASS_SCORE } from '../../scoring/rules/rulesOfTest'
import { currentScore, type SoldierReport } from '../../scoring/soldierReports'
import type { Test } from '../../db/schema'
import { isExcellentFinal } from '../../scoring/pushUps'

const STAFF_PASS_SCORE = 60

export function ResultRow({ report, test }: { report: SoldierReport; test: Test }) {
  const { soldier, score, combat, pushUps } = report
  const current = currentScore(report)
  const passScore = combat
    ? combat.track.thresholdScore
    : testStageOf(test) === 'start'
      ? OPENING_PASS_SCORE
      : STAFF_PASS_SCORE
  const outcome = finalOutcome(report)
  // A soldier who failed a part is red, whatever the weighted score.
  const scoreClass =
    current === null
      ? undefined
      : outcome === 'failed'
        ? 'grade-fail'
        : isExcellentFinal(current, soldier)
          ? 'grade-excellent'
          : current >= passScore
            ? 'grade-pass'
            : 'grade-fail'
  return (
    <tr>
      <td>{soldier.bib ?? ''}</td>
      <td className="name-cell">{soldier.name}</td>
      <td>{report.teamName}</td>
      <td className={`grade-${score.grade}`}>{formatSeconds(report.runSeconds)}</td>
      <td>{score.runScore ?? ''}</td>
      <td className={pushUps === 'failed' ? 'status-failed' : undefined}>
        {combat ? '' : pushUps === 'exempt' ? 'פטור' : (soldier.pushUps ?? '')}
      </td>
      <td>{combat ? '' : (report.pushUpsScore ?? '')}</td>
      <td className={`weighted-score ${scoreClass ?? ''}`.trim()} title={combat?.track.label}>
        {current === null ? '' : combat ? `${current} / ${passScore}` : current}
      </td>
      <td className={`status-${outcome ?? score.status}`}>{finalStatusLabel(report)}</td>
    </tr>
  )
}
