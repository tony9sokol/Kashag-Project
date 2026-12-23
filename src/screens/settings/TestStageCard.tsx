import { setTestStage } from '../../db/testsRepository'
import type { Test, TestStage } from '../../db/schema'
import { testStageOf } from '../../scoring/combat/scoreCombat'

const OPTIONS: Array<{ value: TestStage; label: string }> = [
  { value: 'start', label: 'פתיחה' },
  { value: 'end', label: 'אמצע / סוף' },
]

// Which threshold this test measures against: combat tracks' start or end threshold, and the
// staff pass mark.
export function TestStageCard({ test, isReadOnly }: { test: Test; isReadOnly: boolean }) {
  const stage = testStageOf(test)
  return (
    <div className="card">
      <div className="form-field">
        <span>סוג המבחן</span>
        <div className="segmented-control" role="radiogroup" aria-label="סוג המבחן">
          {OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={stage === option.value}
              disabled={isReadOnly}
              className={`segment ${stage === option.value ? 'selected' : ''}`}
              onClick={() => void setTestStage(test.id, option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <p className="section-hint">
        לוחמים נמדדים מול סף {stage === 'start' ? 'ההתחלה' : 'הסיום'} של המסלול שלהם. מי שאין לו סוג תפקיד או גדוד גפן,
        וכל מי שבגדוד אלון או ארז, נמדד כמטה: ריצה ושכיבות סמיכה, עם ציון עובר {stage === 'start' ? '50' : '60'}.
      </p>
    </div>
  )
}
