import { useState, type ChangeEvent } from 'react'
import { useToast } from '../../components/toast/toastContext'
import type { TestData } from '../../db/schema'
import { replaceRoster } from '../../import/importRoster'
import { parseRosterFile } from '../../import/parseRosterFile'
import { buildRosterTemplate, TEMPLATE_FILE_NAME } from '../../import/rosterTemplate'
import { buildRosterPreview, type RosterPreview as RosterPreviewData } from '../../import/validateRosterRows'
import { downloadFile } from '../../lib/downloadFile'
import { RosterPreview } from './RosterPreview'

interface RosterUploadProps {
  testData: TestData
  onReplaced: () => void
}

export function RosterUpload({ testData, onReplaced }: RosterUploadProps) {
  const showToast = useToast()
  const [preview, setPreview] = useState<RosterPreviewData | null>(null)

  async function handleFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      setPreview(buildRosterPreview(await parseRosterFile(file)))
    } catch {
      showToast('לא הצלחנו לקרוא את הקובץ. שומרים כ-xlsx או csv ומנסים שוב.', 'error')
    }
  }

  async function handleReplace() {
    if (!preview?.isReadable) return
    await replaceRoster(testData.test.id, preview.rows)
    showToast(`הרשימה הוחלפה: ${preview.rows.length} חיילים`)
    setPreview(null)
    onReplaced()
  }

  return (
    <div className="roster-upload">
      <div className="button-row">
        <button type="button" className="button" onClick={() => void downloadTemplate()}>
          הורדת תבנית
        </button>
        <label className="button primary file-button">
          העלאת קובץ
          <input
            type="file"
            aria-label="קובץ רשימה"
            accept=".xlsx,.csv,.txt"
            onChange={(event) => void handleFileChosen(event)}
            hidden
          />
        </label>
      </div>
      {preview && (
        <RosterPreview
          preview={preview}
          testData={testData}
          onReplace={() => void handleReplace()}
          onCancel={() => setPreview(null)}
        />
      )}
    </div>
  )
}

async function downloadTemplate(): Promise<void> {
  downloadFile(await buildRosterTemplate(), TEMPLATE_FILE_NAME)
}
