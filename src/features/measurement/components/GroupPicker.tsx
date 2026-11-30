import { useState } from 'react'
import { unlockAudio } from '../../../shared/deviceFeedback'
import { getSelectedGroupsInOrder } from '../groupSelection'
import type { Measurement } from '../measurement'
import { getGroupsWaitingToStart, hasStarted } from '../measurementSelectors'
import { GroupChipList } from './GroupChipList'

interface GroupPickerProps {
  groupNames: string[]
  measurement: Measurement
  requestCountdown: (groupNames: string[]) => void
  cancelGroupStart: (groupName: string) => void
}

export function GroupPicker({ groupNames, measurement, requestCountdown, cancelGroupStart }: GroupPickerProps) {
  const [selectedGroupNames, setSelectedGroupNames] = useState<string[]>([])
  const waitingGroupNames = getGroupsWaitingToStart(measurement, groupNames)
  const groupsToStart = getSelectedGroupsInOrder(selectedGroupNames, waitingGroupNames)

  function handleStart() {
    unlockAudio()
    requestCountdown(groupsToStart)
    setSelectedGroupNames([])
  }

  return (
    <div className="card">
      <GroupChipList
        groupNames={groupNames}
        measurement={measurement}
        selectedGroupNames={selectedGroupNames}
        onSelectionChange={setSelectedGroupNames}
        onCancelGroupStart={cancelGroupStart}
      />
      <button
        type="button"
        className="wide-button start-button"
        disabled={groupsToStart.length === 0}
        onClick={handleStart}
      >
        {describeStartButton(groupsToStart, hasStarted(measurement))}
      </button>
    </div>
  )
}

function describeStartButton(groupsToStart: string[], hasAnyGroupStarted: boolean): string {
  if (groupsToStart.length > 0) return `הזנקה: ${groupsToStart.join(', ')}`
  return hasAnyGroupStarted ? 'בחר קבוצה להזנקה נוספת' : 'בחר קבוצה להזנקה'
}
