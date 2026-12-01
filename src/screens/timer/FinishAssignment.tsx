import { useToast } from '../../components/toast/toastContext'
import type { Soldier, TestData } from '../../db/schema'
import { assignBib, releaseBibs } from '../../db/soldiersRepository'
import { SoldierSearchField } from '../station/SoldierSearchField'

interface FinishAssignmentProps {
  testData: TestData
  bib: number
  onDone: () => void
}

export function FinishAssignment({ testData, bib, onDone }: FinishAssignmentProps) {
  const showToast = useToast()
  const testId = testData.test.id
  const currentHolder = testData.soldiers.find((soldier) => soldier.bib === bib) ?? null

  async function handleChoose(soldier: Soldier | null) {
    if (!soldier) return
    const previousHolderName = await assignBib(testId, soldier.id, bib)
    showToast(describeAssignment(soldier.name, bib, previousHolderName))
    onDone()
  }

  async function handleRelease() {
    await releaseBibs(testId, [bib])
    onDone()
  }

  return (
    <div className="finish-assignment">
      <SoldierSearchField testData={testData} chosenSoldier={null} onChoose={(soldier) => void handleChoose(soldier)} />
      {currentHolder && (
        <button type="button" className="small-button danger" onClick={() => void handleRelease()}>
          הסרת השם ממספר {bib}
        </button>
      )}
    </div>
  )
}

function describeAssignment(name: string, bib: number, previousHolderName: string | null): string {
  const assigned = `${name} קיבל/ה את מספר ${bib}`
  return previousHolderName ? `${assigned} (במקום ${previousHolderName})` : assigned
}
