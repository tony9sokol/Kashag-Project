import { useState } from 'react'
import { ConfirmButton } from '../components/ConfirmButton'
import { Icon } from '../components/Icon'
import { Sheet } from '../components/Sheet'
import type { TestData } from '../db/schema'
import { closeTest, reopenTest } from '../db/testsRepository'
import { endMeasurement } from '../db/timerRepository'
import { sharedNow } from '../lib/sharedClock'
import { findTestStep } from '../screens/testProgress'
import { readTimerRole } from '../screens/timer/timerRole'

// The rare actions on the whole test, away from the ones used all day.
export function TestMenu({ testData }: { testData: TestData }) {
  const [step, setStep] = useState<ReturnType<typeof findTestStep> | null>(null)
  const testId = testData.test.id
  const close = () => setStep(null)

  return (
    <>
      <button
        type="button"
        className="icon-button"
        aria-label="אפשרויות המבחן"
        onClick={() => setStep(findTestStep(testData, sharedNow()))}
      >
        <Icon name="more" />
      </button>
      {step && (
        <Sheet title={testData.test.name} onClose={close}>
          {step === 'running' && readTimerRole(testId) !== 'start' && (
            <ConfirmButton
              label="סיום מדידה"
              confirmationLabel="לחיצה נוספת לסיום המדידה"
              onConfirm={() => {
                close()
                void endMeasurement(testId)
              }}
              isDanger
            />
          )}
          {step === 'closed' ? (
            <button
              type="button"
              className="button"
              onClick={() => {
                close()
                void reopenTest(testId)
              }}
            >
              פתיחה מחדש
            </button>
          ) : (
            <>
              <ConfirmButton
                label="סגירת המבחן"
                confirmationLabel="לחיצה נוספת לסגירה"
                onConfirm={() => {
                  close()
                  void closeTest(testId)
                }}
              />
              <p className="hint-text">מבחן סגור נעול לעריכה. התוצאות נשארות, ואפשר לפתוח אותו מחדש בכל רגע.</p>
            </>
          )}
        </Sheet>
      )}
    </>
  )
}
