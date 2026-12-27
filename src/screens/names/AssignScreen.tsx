import { useState, type MouseEvent, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../../components/Icon'
import { useToast } from '../../components/toast/toastContext'
import type { Finish, Soldier, TestData } from '../../db/schema'
import { assignBib, releaseBibs } from '../../db/soldiersRepository'
import { findWaveOfSoldier } from '../../db/timerSelectors'
import { describeFinishTime, findSoldierOfFinish } from '../finishTime'
import { countUnnamedFinishes } from '../testProgress'
import { findNextUnnamedBib } from './nextUnnamedBib'
import { QuickSoldierForm } from './QuickSoldierForm'
import { SoldierSearchField } from './SoldierSearchField'

interface AssignScreenProps {
  testData: TestData
  finishes: Finish[]
  bib: number
  // The number to show next, or null to close.
  onBibChange: (bib: number | null) => void
}

// Naming one number after another, with nothing else on the screen. The typing field stays
// the same element for every number, so on iPhone the keyboard never closes in between.
export function AssignScreen({ testData, finishes, bib, onBibChange }: AssignScreenProps) {
  const showToast = useToast()
  const testId = testData.test.id
  const [newRunner, setNewRunner] = useState<{ bib: number; name: string } | null>(null)
  const index = finishes.findIndex((finish) => finish.bib === bib)
  const finish = finishes[index]
  const currentHolder = testData.soldiers.find((soldier) => soldier.bib === bib) ?? null
  const unnamedCount = countUnnamedFinishes(testData)

  function moveOn() {
    onBibChange(findNextUnnamedBib(testData, finishes, bib))
  }

  function handleChoose(soldier: Soldier) {
    const previousBib = soldier.bib
    // Moving on happens in the same tap, before the save finishes, so on iPhone the
    // keyboard stays open on the next number instead of closing and reopening.
    moveOn()
    void assignBib(testId, soldier.id, bib).then((previousHolderName) =>
      showToast(describeAssignment(soldier.name, bib, previousHolderName, previousBib)),
    )
  }

  async function handleRelease() {
    await releaseBibs(testId, [bib])
    onBibChange(null)
  }

  // The number was undone in the timer while it was open here.
  if (!finish) return null

  const isAddingNew = newRunner?.bib === bib
  return createPortal(
    <div
      className="assign-screen"
      role="dialog"
      aria-modal="true"
      aria-label={`שיוך שם למספר ${bib}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onBibChange(null)
      }}
    >
      <div className="assign-top">
        <button type="button" className="icon-button" aria-label="סגירה" onClick={() => onBibChange(null)}>
          <Icon name="close" />
        </button>
        <h2>שיוך שמות</h2>
        <span className="hint-text">{unnamedCount === 1 ? 'נשאר 1' : `נשארו ${unnamedCount}`}</span>
      </div>
      <div className="assign-number">
        <StepButton
          label="המספר הקודם"
          icon="back"
          bib={finishes[index - 1]?.bib}
          onStep={(previousBib) => onBibChange(previousBib)}
        />
        <div className="assign-number-middle">
          <b>{bib}</b>
          <span className="number">{describeFinishTime(testData, finish, findSoldierOfFinish(testData, finish))}</span>
        </div>
        <StepButton
          label="המספר הבא"
          icon="forward"
          bib={finishes[index + 1]?.bib}
          onStep={(nextBib) => onBibChange(nextBib)}
        />
      </div>
      {currentHolder && !isAddingNew && (
        <div className="assign-holder">
          <span>
            עכשיו: <b>{currentHolder.name}</b>
          </span>
          <button
            type="button"
            className="button compact danger"
            aria-label={`הסרת השם ממספר ${bib}`}
            onClick={() => void handleRelease()}
          >
            הסרת השם
          </button>
        </div>
      )}
      {isAddingNew ? (
        <QuickSoldierForm
          testData={testData}
          bib={bib}
          initialName={newRunner.name}
          onCancel={() => setNewRunner(null)}
          onAdded={(name) => {
            showToast(`${name} נוסף/ה וקיבל/ה את מספר ${bib}`)
            moveOn()
          }}
        />
      ) : (
        <SoldierSearchField
          resetKey={bib}
          soldiers={findStartedSoldiers(testData)}
          teams={testData.teams}
          noMatchMessage="אין שם כזה בצוותים שזינקו"
          onChoose={handleChoose}
          onAddNew={(name) => setNewRunner({ bib, name })}
        />
      )}
    </div>,
    document.body,
  )
}

interface StepButtonProps {
  label: string
  icon: 'back' | 'forward'
  bib: number | undefined
  onStep: (bib: number) => void
}

function StepButton({ label, icon, bib, onStep }: StepButtonProps) {
  return (
    <button
      type="button"
      className="icon-button"
      aria-label={label}
      disabled={bib === undefined}
      onPointerDown={keepInputFocused}
      onMouseDown={keepInputFocused}
      onClick={() => bib !== undefined && onStep(bib)}
    >
      <Icon name={icon} />
    </button>
  )
}

// Keeps the keyboard open, as in the suggestion list.
function keepInputFocused(event: PointerEvent<HTMLButtonElement> | MouseEvent<HTMLButtonElement>): void {
  event.preventDefault()
}

function findStartedSoldiers(testData: TestData): Soldier[] {
  return testData.soldiers.filter((soldier) => findWaveOfSoldier(testData.waves, soldier, testData.teams) !== null)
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
