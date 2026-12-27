import type { TestData } from '../db/schema'
import { formatElapsedTime } from '../lib/timeFormatting'
import { useCurrentTime } from '../lib/useCurrentTime'
import { countSoldiers, findFirstStartedAt, findTestStep } from './testProgress'

export function TestStatusLine({ testData }: { testData: TestData }) {
  const currentTime = useCurrentTime(1000)
  const step = findTestStep(testData, currentTime)
  if (step === 'running')
    return (
      <span className="test-status is-live">
        <span className="live-dot" />
        ריצה פעילה · <span className="number">{formatElapsedTime(currentTime - findFirstStartedAt(testData)!)}</span>
      </span>
    )
  if (step === 'countdown')
    return (
      <span className="test-status is-live">
        <span className="live-dot" />
        הזנקה בעוד רגע
      </span>
    )
  const texts = {
    closed: 'סגור לעריכה',
    ended: 'המדידה הסתיימה',
    ready: `${countSoldiers(testData.soldiers.length)} ברשימה`,
    noSoldiers: 'אין עדיין רשימה',
  }
  return <span className="test-status">{texts[step]}</span>
}
