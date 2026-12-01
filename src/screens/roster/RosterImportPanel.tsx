import { useState, type ChangeEvent } from 'react'
import { useToast } from '../../components/toast/toastContext'
import type { TestData } from '../../db/schema'
import { importRosterRows } from '../../import/importRoster'
import { parseRosterFile } from '../../import/parseRosterFile'
import { buildRosterTemplate, TEMPLATE_FILE_NAME } from '../../import/rosterTemplate'
import { buildRosterPreview, type RosterPreview } from '../../import/validateRosterRows'
import { downloadFile } from '../../lib/downloadFile'
import { RosterPreviewTable } from './RosterPreviewTable'

export function RosterImportPanel({ testData }: { testData: TestData }) {
  const showToast = useToast()
  const [preview, setPreview] = useState<RosterPreview | null>(null)

  async function handleFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      setPreview(buildRosterPreview(await parseRosterFile(file), testData))
    } catch {
      showToast('לא הצלחנו לקרוא את הקובץ. שומרים כ-xlsx או csv ומנסים שוב.', 'error')
    }
  }

  async function handleImport() {
    if (!preview?.isReadable) return
    const importedCount = await importRosterRows(testData.test.id, preview.rows)
    showToast(`נוספו ${importedCount} חיילים`)
    setPreview(null)
  }

  return (
    <details className="card import-panel">
      <summary>ייבוא רשימה מאקסל או CSV</summary>
      <div className="control-row">
        <button type="button" className="control-button" onClick={() => void downloadTemplate()}>
          הורדת תבנית
        </button>
        <label className="control-button file-button">
          בחירת קובץ
          <input type="file" accept=".xlsx,.csv,.txt" onChange={(event) => void handleFileChosen(event)} hidden />
        </label>
      </div>
      {preview && (
        <RosterPreviewTable preview={preview} onImport={() => void handleImport()} onCancel={() => setPreview(null)} />
      )}
    </details>
  )
}

async function downloadTemplate(): Promise<void> {
  downloadFile(await buildRosterTemplate(), TEMPLATE_FILE_NAME)
}
