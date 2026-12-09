import { useState } from 'react'
import { useToast } from '../../components/toast/toastContext'
import type { TestData } from '../../db/schema'

interface ExportButtonProps {
  testData: TestData
  label: string
  exportFile: (testData: TestData) => Promise<void>
  isPrimary?: boolean
}

export function ExportButton({ testData, label, exportFile, isPrimary = false }: ExportButtonProps) {
  const showToast = useToast()
  const [isExporting, setIsExporting] = useState(false)

  async function handleClick() {
    setIsExporting(true)
    try {
      await exportFile(testData)
    } catch {
      showToast('הייצוא נכשל. נסו שוב.', 'error')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <button
      type="button"
      className={`wide-button ${isPrimary ? '' : 'secondary'}`.trim()}
      disabled={isExporting || testData.soldiers.length === 0}
      onClick={() => void handleClick()}
    >
      {isExporting ? 'מכין קובץ...' : label}
    </button>
  )
}
