import { ROSTER_COLUMNS } from '../../import/rosterColumns'
import type { RosterPreview } from '../../import/validateRosterRows'

interface RosterPreviewTableProps {
  preview: RosterPreview
  onImport: () => void
  onCancel: () => void
}

export function RosterPreviewTable({ preview, onImport, onCancel }: RosterPreviewTableProps) {
  if (!preview.isReadable) {
    return (
      <p className="field-error">
        בקובץ חסרות העמודות: {preview.missingHeaders.join(', ')}. מורידים את התבנית ומעתיקים אליה.
      </p>
    )
  }
  const validCount = preview.rows.filter((row) => row.errors.length === 0).length
  const errorCount = preview.rows.length - validCount

  return (
    <div className="import-preview">
      <p>
        {validCount} שורות תקינות
        {errorCount > 0 && <span className="warning-text">, {errorCount} עם שגיאות (לא ייובאו)</span>}
      </p>
      <div className="table-scroll">
        <table className="data-table" aria-label="תצוגה מקדימה">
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
            {preview.rows.map((row) => (
              <tr key={row.rowNumber} className={row.errors.length > 0 ? 'grade-fail' : ''}>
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
      <div className="control-row">
        <button type="button" className="wide-button" disabled={validCount === 0} onClick={onImport}>
          ייבוא {validCount} חיילים
        </button>
        <button type="button" className="wide-button secondary" onClick={onCancel}>
          ביטול
        </button>
      </div>
    </div>
  )
}
