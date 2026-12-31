import { useState } from 'react'
import { useTestContext } from '../../app/testContext'
import { SoldierDetailButtons } from '../../components/SoldierDetailButtons'
import { EmptyState } from '../../components/EmptyState'
import { getLiveFinishes } from '../../db/timerSelectors'
import { findSoldierOfFinish } from '../finishTime'
import { FinishAssignment } from './FinishAssignment'
import { FinishRow } from './FinishRow'
import { findNextUnnamedBib } from './nextUnnamedBib'

export function NamesScreen() {
  const { testData, isReadOnly } = useTestContext()
  const [openBib, setOpenBib] = useState<number | null>(null)
  const finishes = getLiveFinishes(testData.finishes)
  const namedCount = finishes.filter((finish) => findSoldierOfFinish(testData, finish) !== null).length

  if (finishes.length === 0)
    return <EmptyState message="עוד אין סיומים. המספרים מופיעים כאן אחרי לחיצה על סיום בטיימר." />
  return (
    <section aria-label="שמות">
      <p className="section-hint">
        {namedCount} מתוך {finishes.length} מספרים עם שם. לוחצים על מספר ומקלידים את השם; אחרי הבחירה נפתח המספר הבא בלי
        שם.
      </p>
      <ol className="finish-list" aria-label="סיומים">
        {finishes.map((finish) => {
          const soldier = findSoldierOfFinish(testData, finish)
          return (
            <li key={finish.id}>
              <FinishRow
                testData={testData}
                finish={finish}
                isOpen={openBib === finish.bib}
                isReadOnly={isReadOnly}
                onToggle={() => setOpenBib(finish.bib)}
              />
              {soldier && (
                <SoldierDetailButtons
                  soldier={soldier}
                  isReadOnly={isReadOnly}
                  waves={testData.waves}
                  teams={testData.teams}
                />
              )}
              {openBib === finish.bib && (
                <FinishAssignment
                  testData={testData}
                  bib={finish.bib}
                  onAssigned={() => setOpenBib(findNextUnnamedBib(testData, finishes, finish.bib))}
                  onDone={() => setOpenBib(null)}
                />
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
