import type { SoldierReport } from '../../scoring/soldierReports'
import { matchesFilter, type ResultFilter } from './resultStatus'

const PARTS: Array<{ filter: ResultFilter; label: string }> = [
  { filter: 'passed', label: 'עברו' },
  { filter: 'failed', label: 'לא עברו' },
  { filter: 'waiting', label: 'ממתינים' },
  { filter: 'missing', label: 'אין זמן' },
]

export function ResultsSummary({ reports }: { reports: SoldierReport[] }) {
  const counted = PARTS.map((part) => ({
    ...part,
    count: reports.filter((report) => matchesFilter(report, part.filter)).length,
  }))
  const exemptCount = reports.filter((report) => report.score.status === 'exempt').length
  return (
    <div className="card card-stack">
      <dl className="results-summary">
        {counted.map((part) => (
          <div key={part.filter} className={`is-${part.filter}`}>
            <dd>{part.count}</dd>
            <dt>{part.label}</dt>
          </div>
        ))}
      </dl>
      <div className="progress-bar results-bar" aria-hidden="true">
        {counted
          .filter((part) => part.count > 0)
          .map((part) => (
            <span key={part.filter} className={`is-${part.filter}`} style={{ flexGrow: part.count }} />
          ))}
      </div>
      {exemptCount > 0 && (
        <p className="detail-text">
          {exemptCount === 1 ? 'ועוד אחד פטור מהמבחן' : `ועוד ${exemptCount} פטורים מהמבחן`}
        </p>
      )}
    </div>
  )
}
