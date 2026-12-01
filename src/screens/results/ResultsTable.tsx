import type { Test } from '../../db/schema'
import type { SoldierReport } from '../../scoring/soldierReports'
import { ENTERED_STATIONS_BY_KIND, STATION_LABELS } from '../../scoring/types'
import { ResultRow } from './ResultRow'

interface ResultsTableProps {
  test: Test
  reports: SoldierReport[]
  isReadOnly: boolean
}

export function ResultsTable({ test, reports, isReadOnly }: ResultsTableProps) {
  const stations = ENTERED_STATIONS_BY_KIND[test.kind]
  return (
    <div className="table-scroll card">
      <table className="data-table results-table" aria-label="טבלת תוצאות">
        <thead>
          <tr>
            <th>מספר</th>
            <th>שם</th>
            <th>צוות</th>
            <th>{STATION_LABELS.run}</th>
            {stations.map((station) => (
              <th key={station}>{STATION_LABELS[station]}</th>
            ))}
            {test.kind === 'alon' ? <th>ציון</th> : <th>מצטיין</th>}
            <th>סטטוס</th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => (
            <ResultRow
              key={report.soldier.id}
              test={test}
              report={report}
              stations={stations}
              isReadOnly={isReadOnly}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
