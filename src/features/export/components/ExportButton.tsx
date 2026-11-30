import { useState } from 'react'
import type { Measurement } from '../../measurement/measurement'
import { hasStarted } from '../../measurement/measurementSelectors'
import { exportResults } from '../exportResults'

type ExportStatus = 'idle' | 'exporting' | 'failed'

interface ExportButtonProps {
  measurement: Measurement
}

export function ExportButton({ measurement }: ExportButtonProps) {
  const [exportStatus, setExportStatus] = useState<ExportStatus>('idle')

  async function handleClick() {
    setExportStatus('exporting')
    try {
      await exportResults(measurement)
      setExportStatus('idle')
    } catch {
      setExportStatus('failed')
    }
  }

  return (
    <div className="export-area">
      <button
        type="button"
        className="wide-button secondary"
        disabled={!hasStarted(measurement) || exportStatus === 'exporting'}
        onClick={handleClick}
      >
        {exportStatus === 'exporting' ? 'מכין קובץ...' : 'ייצוא לאקסל'}
      </button>
      {exportStatus === 'failed' && <p className="warning-text">הייצוא נכשל. נסו שוב.</p>}
    </div>
  )
}
