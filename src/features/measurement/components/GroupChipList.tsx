import { useCurrentTime } from '../../../shared/useCurrentTime'
import { useTemporaryArming } from '../../../shared/useTemporaryArming'
import { areAllGroupsSelected, toggleAllGroupsSelection, toggleGroupSelection } from '../groupSelection'
import type { Measurement } from '../measurement'
import { getGroupsWaitingToStart } from '../measurementSelectors'
import { GroupChip } from './GroupChip'

const CLOCK_REFRESH_MILLISECONDS = 1000

interface GroupChipListProps {
  groupNames: string[]
  measurement: Measurement
  selectedGroupNames: string[]
  onSelectionChange: (selectedGroupNames: string[]) => void
  onCancelGroupStart: (groupName: string) => void
}

export function GroupChipList(props: GroupChipListProps) {
  const { groupNames, measurement, selectedGroupNames, onSelectionChange, onCancelGroupStart } = props
  const currentTime = useCurrentTime(CLOCK_REFRESH_MILLISECONDS)
  const { armedValue: groupArmedForCancel, arm, disarm } = useTemporaryArming<string>()
  const waitingGroupNames = getGroupsWaitingToStart(measurement, groupNames)

  function handleStartedGroupClick(groupName: string) {
    if (groupArmedForCancel !== groupName) {
      arm(groupName)
      return
    }
    disarm()
    onCancelGroupStart(groupName)
  }

  function handleWaitingGroupClick(groupName: string) {
    disarm()
    onSelectionChange(toggleGroupSelection(selectedGroupNames, groupName))
  }

  function handleSelectAllClick() {
    disarm()
    onSelectionChange(toggleAllGroupsSelection(selectedGroupNames, waitingGroupNames))
  }

  return (
    <div className="chip-list">
      {waitingGroupNames.length > 1 && (
        <button
          type="button"
          className={areAllGroupsSelected(selectedGroupNames, waitingGroupNames) ? 'chip selected' : 'chip'}
          onClick={handleSelectAllClick}
        >
          כל הקבוצות
        </button>
      )}
      {groupNames.map((groupName) => (
        <GroupChip
          key={groupName}
          groupName={groupName}
          startTime={measurement.groupStartTimes[groupName] ?? null}
          currentTime={currentTime}
          isSelected={selectedGroupNames.includes(groupName)}
          isArmedForCancel={groupArmedForCancel === groupName}
          onStartedClick={() => handleStartedGroupClick(groupName)}
          onWaitingClick={() => handleWaitingGroupClick(groupName)}
        />
      ))}
    </div>
  )
}
