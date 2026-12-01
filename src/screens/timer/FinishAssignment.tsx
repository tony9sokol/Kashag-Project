import { useToast } from '../../components/toast/toastContext'
import type { Soldier, TestData } from '../../db/schema'
import { assignBib, releaseBibs } from '../../db/soldiersRepository'
import { getStartedTeamIds } from '../../db/timerSelectors'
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
      <SoldierSearchField
        soldiers={findStartedSoldiers(testData)}
        teams={testData.teams}
        chosenSoldier={null}
        noMatchMessage="אין שם כזה בצוותים שזינקו"
        onChoose={(soldier) => void handleChoose(soldier)}
      />
      {currentHolder && (
        <button type="button" className="small-button danger" onClick={() => void handleRelease()}>
          הסרת השם ממספר {bib}
        </button>
      )}
    </div>
  )
}

function findStartedSoldiers(testData: TestData): Soldier[] {
  const startedTeamIds = getStartedTeamIds(testData.waves)
  return testData.soldiers.filter((soldier) => startedTeamIds.has(soldier.teamId))
}

function describeAssignment(name: string, bib: number, previousHolderName: string | null): string {
  const assigned = `${name} קיבל/ה את מספר ${bib}`
  return previousHolderName ? `${assigned} (במקום ${previousHolderName})` : assigned
}
