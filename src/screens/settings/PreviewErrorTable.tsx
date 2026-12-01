import { ROSTER_COLUMNS } from '../../import/rosterColumns'
import type { PreviewRow } from '../../import/validateRosterRows'

export function PreviewErrorTable({ rows }: { rows: PreviewRow[] }) {
  return (
    <div className="table-scroll">
      <table className="data-table" aria-label="שורות עם שגיאות">
        <thead>
          <tr>
            <th>שורה</th>
            {ROSTER_COLUMNS.map((column) => (
              <th key={column.field}>{column.header}</th>
            ))}
            <th>בעיות</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.rowNumber} className="grade-fail">
              <td>{row.rowNumber}</td>
              {ROSTER_COLUMNS.map((column) => (
                <td key={column.field}>{row.values[column.field]}</td>
              ))}
              <td>{row.errors.join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
