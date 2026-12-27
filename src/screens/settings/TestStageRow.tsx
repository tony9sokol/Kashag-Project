import { useState } from 'react'
import { Icon } from '../../components/Icon'
import { Sheet } from '../../components/Sheet'
import { setTestStage } from '../../db/testsRepository'
import type { Test, TestStage } from '../../db/schema'
import { testStageOf } from '../../scoring/combat/scoreCombat'

const OPTIONS: Array<{ value: TestStage; label: string }> = [
  { value: 'start', label: 'פתיחה' },
  { value: 'end', label: 'אמצע / סוף' },
]

// Which threshold this test measures against: combat tracks' start or end threshold, and the
// staff pass mark.
export function TestStageRow({ test, isReadOnly }: { test: Test; isReadOnly: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  const stage = testStageOf(test)
  return (
    <>
      <button type="button" className="row setting-row" disabled={isReadOnly} onClick={() => setIsOpen(true)}>
        <span className="row-text row-title">סוג המבחן</span>
        <span className="hint-text">{OPTIONS.find((option) => option.value === stage)?.label}</span>
        {!isReadOnly && <Icon name="forward" size={18} />}
      </button>
      {isOpen && (
        <Sheet title="סוג המבחן" onClose={() => setIsOpen(false)}>
          <div className="segmented-control" role="radiogroup" aria-label="סוג המבחן">
            {OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={stage === option.value}
                className={`segment ${stage === option.value ? 'selected' : ''}`}
                onClick={() => void setTestStage(test.id, option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <p className="hint-text">
            לוחמים נמדדים מול סף {stage === 'start' ? 'ההתחלה' : 'הסיום'} של המסלול שלהם. מי שאין לו רמת מבחן או גדוד
            גפן, וכל מי שבגדוד אלון או ארז, נמדד כמטה: ריצה ושכיבות סמיכה, עם ציון עובר{' '}
            {stage === 'start' ? '50' : '60'}.
          </p>
        </Sheet>
      )}
    </>
  )
}
