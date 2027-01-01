import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../../components/Icon'
import { SoldierDetailButtons } from '../../components/SoldierDetailButtons'
import { useToast } from '../../components/toast/toastContext'
import type { Finish, Soldier, TestData } from '../../db/schema'
import { assignBib, releaseBibs } from '../../db/soldiersRepository'
import { findWaveOfSoldier } from '../../db/timerSelectors'
import { describeFinishTime, findSoldierOfFinish } from '../finishTime'
import { keepInputFocused } from '../../components/keepInputFocused'
import { NumberGrid } from './NumberGrid'
import type { OpenNumber } from './openNumber'
import { QuickSoldierForm } from './QuickSoldierForm'
import { SoldierSearchField } from './SoldierSearchField'

interface AssignScreenProps {
  testData: TestData
  finishes: Finish[]
  open: OpenNumber
  // The number to show next, 'choose' to ask which, or null to close.
  onOpenChange: (open: OpenNumber | null) => void
}

// Naming numbers one after another without leaving, in whatever order the soldiers come. After
// each name the screen asks for the next number instead of guessing it: a guess would give the
// next soldier in line someone else's time. The typing field stays
// the same element for every number, so on iPhone the keyboard never closes in between.
export function AssignScreen({ testData, finishes, open, onOpenChange }: AssignScreenProps) {
  const showToast = useToast()
  const testId = testData.test.id
  const [newRunner, setNewRunner] = useState<{ bib: number; name: string } | null>(null)
  const bib = open === 'choose' ? null : open
  const index = finishes.findIndex((finish) => finish.bib === bib)
  const finish = finishes[index]
  const currentHolder = finish ? findSoldierOfFinish(testData, finish) : null
  const unnamedBibs = finishes
    .filter((other) => findSoldierOfFinish(testData, other) === null)
    .map((other) => other.bib)

  function moveOn(namedBib: number) {
    setNewRunner(null)
    onOpenChange(unnamedBibs.some((other) => other !== namedBib) ? 'choose' : null)
  }

  function handleChoose(soldier: Soldier) {
    if (bib === null) return
    const previousBib = soldier.bib
    // Moving on happens in the same tap, before the save finishes, so on iPhone the
    // keyboard stays open on the next number instead of closing and reopening.
    moveOn(bib)
    void assignBib(testId, soldier.id, bib).then((previousHolderName) =>
      showToast(describeAssignment(soldier.name, bib, previousHolderName, previousBib)),
    )
  }

  // The number was undone in the timer while it was open here.
  if (bib !== null && !finish) return null

  const isAddingNew = bib !== null && newRunner?.bib === bib
  return createPortal(
    <div
      className="assign-screen"
      role="dialog"
      aria-modal="true"
      aria-label={bib === null ? 'בחירת מספר לשיוך' : `שיוך שם למספר ${bib}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onOpenChange(null)
      }}
    >
      <div className="assign-top">
        <button type="button" className="icon-button" aria-label="סגירה" onClick={() => onOpenChange(null)}>
          <Icon name="close" />
        </button>
        <h2>שיוך שמות</h2>
        <span className="hint-text">{unnamedBibs.length === 1 ? 'נשאר 1' : `נשארו ${unnamedBibs.length}`}</span>
      </div>
      {bib === null ? (
        <div className="assign-number is-choosing">
          <b>איזה מספר עכשיו?</b>
        </div>
      ) : (
        <div className="assign-number">
          <StepButton
            label="המספר הקודם"
            icon="back"
            bib={finishes[index - 1]?.bib}
            onStep={(previousBib) => onOpenChange(previousBib)}
          />
          <div className="assign-number-middle">
            <b>{bib}</b>
            <span className="number">
              {describeFinishTime(testData, finish, findSoldierOfFinish(testData, finish))}
            </span>
          </div>
          <StepButton
            label="המספר הבא"
            icon="forward"
            bib={finishes[index + 1]?.bib}
            onStep={(nextBib) => onOpenChange(nextBib)}
          />
        </div>
      )}
      {currentHolder && bib !== null && !isAddingNew && (
        <div className="assign-holder">
          <span>
            עכשיו: <b>{currentHolder.name}</b>
          </span>
          <button
            type="button"
            className="button compact danger"
            aria-label={`הסרת השם ממספר ${bib}`}
            onClick={() => void releaseBibs(testId, [bib])}
          >
            הסרת השם
          </button>
        </div>
      )}
      {currentHolder && !isAddingNew && (
        <SoldierDetailButtons
          soldier={currentHolder}
          isReadOnly={false}
          waves={testData.waves}
          teams={testData.teams}
        />
      )}
      {isAddingNew ? (
        <QuickSoldierForm
          testData={testData}
          bib={bib}
          initialName={newRunner.name}
          onCancel={() => setNewRunner(null)}
          onAdded={(name) => {
            showToast(`${name} נוסף/ה וקיבל/ה את מספר ${bib}`)
            moveOn(bib)
          }}
        />
      ) : (
        <SoldierSearchField
          bib={bib}
          finishNumbers={finishes.map((other) => other.bib)}
          onChooseNumber={onOpenChange}
          // Everyone on the list, so a name is found even if its company was started under
          // another name; one whose team did not start is marked, not hidden.
          soldiers={testData.soldiers}
          notStartedIds={findNotStartedIds(testData)}
          teams={testData.teams}
          noMatchMessage="אין שם כזה ברשימה"
          onChoose={handleChoose}
          onAddNew={(name) => bib !== null && setNewRunner({ bib, name })}
        >
          {unnamedBibs.length > 0 && (
            <div className="number-choice">
              <h3 className="group-heading">מחכים לשם</h3>
              <NumberGrid bibs={unnamedBibs} currentBib={bib} onChoose={onOpenChange} />
            </div>
          )}
        </SoldierSearchField>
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
