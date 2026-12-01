import { memo } from 'react'
import type { EnteredStation, Test } from '../../db/schema'
import { formatSeconds } from '../../lib/timeFormatting'
import type { SoldierReport } from '../../scoring/soldierReports'
import { STATUS_LABELS } from '../../scoring/types'
import { EditableResultCell } from './EditableResultCell'

interface ResultRowProps {
  test: Test
  report: SoldierReport
  stations: EnteredStation[]
  isReadOnly: boolean
}

export const ResultRow = memo(function ResultRow({ test, report, stations, isReadOnly }: ResultRowProps) {
  const { soldier, score } = report
  return (
    <tr>
      <td>{soldier.bib ?? ''}</td>
      <td className="name-cell">{soldier.name}</td>
      <td>{report.teamName}</td>
      <td className={`grade-${score.grades.run ?? 'missing'}`}>{formatSeconds(report.runSeconds)}</td>
      {stations.map((station) => (
        <EditableResultCell
          key={station}
          testId={test.id}
          soldier={soldier}
          station={station}
          value={report.results[station] ?? null}
          grade={score.grades[station] ?? 'missing'}
          isReadOnly={isReadOnly}
        />
      ))}
      <td>{test.kind === 'alon' ? (score.finalScore ?? '') : score.excellentCount}</td>
      <td className={`status-${score.status}`}>{STATUS_LABELS[score.status]}</td>
    </tr>
  )
}, areRowPropsEqual)

function areRowPropsEqual(previous: ResultRowProps, next: ResultRowProps): boolean {
  return (
    previous.test === next.test &&
    previous.isReadOnly === next.isReadOnly &&
    previous.stations === next.stations &&
    JSON.stringify(previous.report) === JSON.stringify(next.report)
  )
}
