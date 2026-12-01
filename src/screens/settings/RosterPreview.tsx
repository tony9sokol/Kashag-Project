import { ConfirmButton } from '../../components/ConfirmButton'
import type { TestData } from '../../db/schema'
import { planRosterReplacement } from '../../import/rosterReplacement'
import type { RosterPreview as RosterPreviewData } from '../../import/validateRosterRows'
import { PreviewErrorTable } from './PreviewErrorTable'

interface RosterPreviewProps {
  preview: RosterPreviewData
  testData: TestData
  onReplace: () => void
  onCancel: () => void
}

export function RosterPreview({ preview, testData, onReplace, onCancel }: RosterPreviewProps) {
  if (!preview.isReadable) {
    return (
      <p className="field-error">
        בקובץ חסרות העמודות: {preview.missingHeaders.join(', ')}. מורידים את התבנית ומעתיקים אליה.
      </p>
    )
  }
  const errorRows = preview.rows.filter((row) => row.errors.length > 0)
  const plan = planRosterReplacement(preview.rows, testData.teams, testData.soldiers)

  return (
    <div className="import-preview">
      {errorRows.length > 0 ? (
        <p className="field-error">יש {errorRows.length} שורות עם שגיאות. מתקנים את הקובץ ומעלים שוב.</p>
      ) : (
        <p>
          {preview.rows.length} חיילים בקובץ: {plan.added.length} חדשים, {plan.kept.length} נשארים,{' '}
          {plan.removed.length} יוסרו.
        </p>
      )}
      {errorRows.length > 0 && <PreviewErrorTable rows={errorRows} />}
      <div className="control-row">
        <ConfirmButton
          label="החלפת הרשימה"
          confirmationLabel={plan.removed.length > 0 ? `להחליף? ${plan.removed.length} יוסרו` : 'להחליף?'}
          onConfirm={onReplace}
          isDisabled={errorRows.length > 0 || preview.rows.length === 0}
        />
        <button type="button" className="control-button" onClick={onCancel}>
          ביטול
        </button>
      </div>
    </div>
  )
}
