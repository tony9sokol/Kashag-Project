import { Icon } from '../../components/Icon'
import { reopenTest } from '../../db/testsRepository'
import { useRole } from '../../space/roleContext'

// A closed test hides every editing control; say so, and offer the way back, instead of
// leaving the upload to silently disappear.
export function ClosedTestNotice({ testId }: { testId: string }) {
  const isStaff = useRole() === 'staff'
  return (
    <div className="card notice-card" role="status">
      <Icon name="lock" />
      <div>
        <b>המבחן סגור לעריכה</b>
        <p className="hint-text">
          {isStaff ? 'כדי לשנות משהו, פותחים אותו מחדש.' : 'רק המדא״גיות יכולות לפתוח אותו מחדש.'}
        </p>
      </div>
      {isStaff && (
        <button type="button" className="button compact" onClick={() => void reopenTest(testId)}>
          פתיחה מחדש
        </button>
      )}
    </div>
  )
}
