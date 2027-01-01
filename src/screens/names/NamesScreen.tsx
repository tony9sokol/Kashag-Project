import { useState, type ReactNode } from 'react'
import { useTestContext } from '../../app/testContext'
import { EmptyState } from '../../components/EmptyState'
import { SoldierDetailButtons } from '../../components/SoldierDetailButtons'
import { ProgressBar } from '../../components/ProgressBar'
import { getLiveFinishes } from '../../db/timerSelectors'
import { findSoldierOfFinish } from '../finishTime'
import { AssignScreen } from './AssignScreen'
import type { OpenNumber } from './openNumber'
import { FinishRow } from './FinishRow'

type Filter = 'unnamed' | 'all'

export function NamesScreen() {
  const { testData, isReadOnly } = useTestContext()
  const [openBib, setOpenBib] = useState<OpenNumber | null>(null)
  const [filter, setFilter] = useState<Filter>('unnamed')
  const finishes = getLiveFinishes(testData.finishes)
  const unnamed = finishes.filter((finish) => findSoldierOfFinish(testData, finish) === null)
  const namedCount = finishes.length - unnamed.length
  const shown = filter === 'all' ? finishes : unnamed

  if (finishes.length === 0)
    return <EmptyState icon="names" message="עוד אין סיומים. המספרים מופיעים כאן אחרי לחיצה על סיום בטיימר." />
  return (
    <section className="screen" aria-label="שמות">
      <div className="card card-stack">
        <div className="title-row">
          <h2 className="screen-title">{describeWaiting(unnamed.length)}</h2>
          <span className="hint-text">
            {namedCount} מתוך {finishes.length}
          </span>
        </div>
        <ProgressBar done={namedCount} total={finishes.length} />
        {!isReadOnly && unnamed.length > 0 && (
          <button type="button" className="button primary" onClick={() => setOpenBib('choose')}>
            שיוך שמות
          </button>
        )}
      </div>
      <div className="segmented-control" role="group" aria-label="אילו מספרים להציג">
        <FilterButton isSelected={filter === 'unnamed'} onSelect={() => setFilter('unnamed')}>
          בלי שם · {unnamed.length}
        </FilterButton>
        <FilterButton isSelected={filter === 'all'} onSelect={() => setFilter('all')}>
          כל המספרים · {finishes.length}
        </FilterButton>
      </div>
      {shown.length > 0 && (
        <ol className="row-list" aria-label="סיומים">
          {shown.map((finish) => {
            const soldier = findSoldierOfFinish(testData, finish)
            return (
              <li key={finish.id}>
                <FinishRow
                  testData={testData}
                  finish={finish}
                  isReadOnly={isReadOnly}
                  onOpen={() => setOpenBib(finish.bib)}
                />
                {soldier && (
                  <SoldierDetailButtons
                    soldier={soldier}
                    isReadOnly={isReadOnly}
                    waves={testData.waves}
                    teams={testData.teams}
                  />
                )}
              </li>
            )
          })}
        </ol>
      )}
      {openBib !== null && !isReadOnly && (
        <AssignScreen testData={testData} finishes={finishes} open={openBib} onOpenChange={setOpenBib} />
      )}
    </section>
  )
}

function FilterButton(props: { isSelected: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className={`segment ${props.isSelected ? 'selected' : ''}`.trim()}
      aria-pressed={props.isSelected}
      onClick={props.onSelect}
    >
      {props.children}
    </button>
  )
}

function describeWaiting(unnamedCount: number): string {
  if (unnamedCount === 0) return 'לכל המספרים יש שם'
  return unnamedCount === 1 ? 'מספר אחד מחכה לשם' : `${unnamedCount} מספרים מחכים לשם`
}
