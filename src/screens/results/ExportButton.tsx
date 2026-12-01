import { useState } from 'react'
import { useToast } from '../../components/toast/toastContext'
import type { TestData } from '../../db/schema'
import { exportResults } from '../../export/exportResults'

export function ExportButton({ testData }: { testData: TestData }) {
  const showToast = useToast()
  const [isExporting, setIsExporting] = useState(false)

  async function handleClick() {
    setIsExporting(true)
    try {
      await exportResults(testData)
    } catch {
      showToast('הייצוא נכשל. נסו שוב.', 'error')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <button
      type="button"
      className="wide-button export-button"
      disabled={isExporting || testData.soldiers.length === 0}
      onClick={() => void handleClick()}
    >
      {isExporting ? 'מכין קובץ...' : 'ייצוא לאקסל'}
    </button>
  )
}
