import { Sheet } from '../../components/Sheet'
import { StatusTag } from '../../components/StatusTag'
import { describeSoldierDetails, describeSoldierMarks } from '../../db/soldierValidation'
import { formatSeconds } from '../../lib/timeFormatting'
import { combatEventLabel } from '../../scoring/combat/scoreCombat'
import type { SoldierReport } from '../../scoring/soldierReports'
import { COMBAT_CELLS } from '../strength/strengthCells'
import { describeResult } from './resultStatus'
import { findCurrentScore } from './weightedScore'

const NOTHING = '–'

interface ResultDetailsProps {
  report: SoldierReport
  teamLabel: string
  onClose: () => void
}

// Everything behind one row: what does not fit on a phone's width.
export function ResultDetails({ report, teamLabel, onClose }: ResultDetailsProps) {
  const { soldier, combat, score } = report
  const result = describeResult(report)
  const marks = [...describeSoldierMarks(soldier), ...describeSoldierDetails(soldier)]
  return (
    <Sheet title={soldier.name} onClose={onClose}>
      <div className="title-row">
        <span className="hint-text">{[teamLabel, ...marks].join(' · ')}</span>
        <StatusTag tone={result.tone} label={result.label} />
      </div>
      <dl className="detail-list">
        <Detail label="מספר סיום" value={soldier.bib} />
        <Detail label="זמן ריצה" value={formatSeconds(report.runSeconds) || null} />
        <Detail label="ציון ריצה" value={score.runScore} />
        {combat ? (
          COMBAT_CELLS.map(({ event, field, kind }) => (
            <Detail
              key={field}
              label={combatEventLabel(event, combat.track)}
              value={describeExercise(kind === 'time', soldier[field], combat.scores[event])}
            />
          ))
        ) : (
          <>
            <Detail label="שכיבות סמיכה" value={soldier.isPushUpsExempt ? 'פטור' : soldier.pushUps} />
            <Detail label="ציון שכיבות" value={report.pushUpsScore} />
          </>
        )}
        <Detail label="ציון משוקלל" value={findCurrentScore(report)} />
        {combat && <Detail label={`סף · ${combat.track.label}`} value={combat.track.thresholdScore} />}
        {soldier.notes && <Detail label="הערות" value={soldier.notes} />}
      </dl>
      {report.timingIssue && <p className="hint-text">{report.timingIssue}</p>}
    </Sheet>
  )
}

function Detail({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value ?? NOTHING}</dd>
    </div>
  )
}

function describeExercise(isTime: boolean, value: number | null | undefined, score: number | null): string | null {
  if (typeof value !== 'number') return null
  return `${isTime ? formatSeconds(value) : value}${score === null ? '' : ` · ציון ${score}`}`
}
