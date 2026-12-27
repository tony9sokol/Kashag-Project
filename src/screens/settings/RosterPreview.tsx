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
  const isDisabled = errorRows.length > 0 || preview.rows.length === 0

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
      <div className="button-row">
        {/* Only an upload that removes soldiers can lose numbers, so only that one asks again. */}
        {plan.removed.length > 0 ? (
          <ConfirmButton
            label="החלפת הרשימה"
            confirmationLabel={`להחליף? ${plan.removed.length} יוסרו`}
            onConfirm={onReplace}
            isDisabled={isDisabled}
            isDanger
          />
        ) : (
          <button type="button" className="button primary" disabled={isDisabled} onClick={onReplace}>
            {testData.soldiers.length === 0 ? 'טעינת הרשימה' : 'עדכון הרשימה'}
          </button>
        )}
        <button type="button" className="button" onClick={onCancel}>
          ביטול
        </button>
      </div>
    </div>
  )
}
