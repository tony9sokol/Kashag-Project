import { useLayoutEffect, useRef, useState } from 'react'
import { useToast } from '../../components/toast/toastContext'
import type { Soldier, TestData } from '../../db/schema'
import { assignBib, releaseBibs } from '../../db/soldiersRepository'
import { findWaveOfSoldier } from '../../db/timerSelectors'
import { QuickSoldierForm } from './QuickSoldierForm'
import { SoldierSearchField } from './SoldierSearchField'

interface FinishAssignmentProps {
  testData: TestData
  bib: number
  onAssigned: () => void
  onDone: () => void
}

export function FinishAssignment({ testData, bib, onAssigned, onDone }: FinishAssignmentProps) {
  const showToast = useToast()
  const testId = testData.test.id
  const currentHolder = testData.soldiers.find((soldier) => soldier.bib === bib) ?? null
  const containerRef = useRef<HTMLDivElement>(null)
  const [newRunnerName, setNewRunnerName] = useState<string | null>(null)

  // Keep the opened number and its field on screen without jumping the page around.
  useLayoutEffect(() => {
    containerRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [])

  function handleChoose(soldier: Soldier) {
    const previousBib = soldier.bib
    // Moving on happens in the same tap, before the save finishes, so on iPhone the
    // keyboard stays open on the next number instead of closing and reopening.
    onAssigned()
    void assignBib(testId, soldier.id, bib).then((previousHolderName) =>
      showToast(describeAssignment(soldier.name, bib, previousHolderName, previousBib)),
    )
  }

  async function handleRelease() {
    await releaseBibs(testId, [bib])
    onDone()
  }

  if (newRunnerName !== null)
    return (
      <div className="finish-assignment" ref={containerRef}>
        <QuickSoldierForm
          testData={testData}
          bib={bib}
          initialName={newRunnerName}
          onCancel={() => setNewRunnerName(null)}
          onAdded={(name) => {
            showToast(`${name} נוסף/ה וקיבל/ה את מספר ${bib}`)
            onAssigned()
          }}
        />
      </div>
    )

  return (
    <div className="finish-assignment" ref={containerRef}>
      <SoldierSearchField
        // Everyone on the list, so a name is found even if its company was started under
        // another name; one whose team did not start is marked, not hidden.
        soldiers={testData.soldiers}
        notStartedIds={findNotStartedIds(testData)}
        teams={testData.teams}
        noMatchMessage="אין שם כזה ברשימה"
        onChoose={(soldier) => void handleChoose(soldier)}
        onAddNew={setNewRunnerName}
      />
      <div className="control-row">
        {currentHolder && (
          <button type="button" className="small-button danger" onClick={() => void handleRelease()}>
            הסרת השם ממספר {bib}
          </button>
        )}
        <button type="button" className="small-button" onClick={onDone}>
          סגירה
        </button>
      </div>
    </div>
  )
}

function findNotStartedIds(testData: TestData): Set<string> {
  return new Set(
    testData.soldiers
      .filter((soldier) => findWaveOfSoldier(testData.waves, soldier, testData.teams) === null)
      .map((soldier) => soldier.id),
  )
}

function describeAssignment(
  name: string,
  bib: number,
  previousHolderName: string | null,
  previousBib: number | null,
): string {
  const notes = [
    previousHolderName ? `במקום ${previousHolderName}` : null,
    previousBib !== null && previousBib !== bib ? `הועבר ממספר ${previousBib}` : null,
  ].filter((note) => note !== null)
  const assigned = `${name} קיבל/ה את מספר ${bib}`
  return notes.length > 0 ? `${assigned} (${notes.join(', ')})` : assigned
}
