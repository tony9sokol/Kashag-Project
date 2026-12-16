import { takeOverTimer } from '../../db/timerRepository'
import { getLiveFinishes } from '../../db/timerSelectors'
import type { TestData } from '../../db/schema'
import { useTemporaryArming } from '../../lib/useTemporaryArming'

// Shown on a phone that is not measuring: it watches the timer, and can take it over when
// the measuring phone is stuck or out of battery. Only one phone measures at a time.
export function TakeOverCard({ testData }: { testData: TestData }) {
  const { armedValue, arm, disarm } = useTemporaryArming<true>()
  const lastBib = getLiveFinishes(testData.finishes).at(-1)?.bib ?? 0

  function handleClick() {
    if (!armedValue) {
      arm(true)
      return
    }
    disarm()
    void takeOverTimer(testData.test.id)
  }

  return (
    <div className="card take-over-card">
      <p className="section-hint">
        הטיימר פועל בטלפון אחר, וכאן רק צופים. אם הוא נתקע או שהסוללה נגמרה, אפשר להעביר את המדידה לטלפון הזה.
        {lastBib > 0 && ` ההגעה האחרונה שהגיעה לכאן: מספר ${lastBib}.`}
      </p>
      <button
        type="button"
        className={`wide-button secondary ${armedValue ? 'armed-wide' : ''}`.trim()}
        onClick={handleClick}
      >
        {armedValue ? 'לחיצה נוספת: המדידה עוברת לטלפון הזה' : 'לקחת את הטיימר לטלפון הזה'}
      </button>
    </div>
  )
}
