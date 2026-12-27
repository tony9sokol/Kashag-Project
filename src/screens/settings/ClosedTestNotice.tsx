import { Icon } from '../../components/Icon'
import { reopenTest } from '../../db/testsRepository'

// A closed test hides every editing control; say so, and offer the way back, instead of
// leaving the upload to silently disappear.
export function ClosedTestNotice({ testId }: { testId: string }) {
  return (
    <div className="card notice-card" role="status">
      <Icon name="lock" />
      <div>
        <b>המבחן סגור לעריכה</b>
        <p className="hint-text">כדי לשנות משהו, פותחים אותו מחדש.</p>
      </div>
      <button type="button" className="button compact" onClick={() => void reopenTest(testId)}>
        פתיחה מחדש
      </button>
    </div>
  )
}
