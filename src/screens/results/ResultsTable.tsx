import type { SoldierReport } from '../../scoring/soldierReports'
import { ResultRow } from './ResultRow'

export function ResultsTable({ reports }: { reports: SoldierReport[] }) {
  return (
    <div className="table-scroll card">
      <table className="data-table results-table" aria-label="טבלת תוצאות">
        <thead>
          <tr>
            <th>מספר</th>
            <th>שם</th>
            <th>צוות</th>
            <th>זמן ריצה</th>
            <th>ציון</th>
            <th>שכיבות</th>
            <th>תוצאה</th>
            <th>סטטוס</th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => (
            <ResultRow key={report.soldier.id} report={report} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
